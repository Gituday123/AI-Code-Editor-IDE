import fs from "fs/promises"
import path from "path"
import pty from "node-pty"

// the "node" user in the Docker image
const SHELL_UID = 1000

const isRoot = process.getuid?.() === 0

// Nothing from the service's environment (database URLs, keys) reaches the shell.
const shellEnv = (home) => {
    if (process.platform === "win32") {
        const { PATH, SystemRoot, TEMP, TMP } = process.env
        return { PATH, SystemRoot, TEMP, TMP, USERPROFILE: home }
    }
    return {
        PATH: "/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
        HOME: home,
        LANG: "C.UTF-8",
        TERM: "xterm-256color",
        FORCE_COLOR: "1",
    }
}

// Hands the synced files to the shell user. lchown never follows a symlink.
export const giveToShellUser = async (target) => {
    if (!isRoot) return
    const stat = await fs.lstat(target)
    if (stat.isDirectory()) {
        for (const name of await fs.readdir(target)) {
            await giveToShellUser(path.join(target, name))
        }
    }
    await fs.lchown(target, SHELL_UID, SHELL_UID)
}

export const spawnShell = ({ cwd, cols, rows }) => {
    let file = process.platform === "win32" ? "powershell.exe" : "bash"
    let args = []

    // A root shell could read the secrets back out of /proc, so drop to another user.
    if (isRoot) {
        args = [`--reuid=${SHELL_UID}`, `--regid=${SHELL_UID}`, "--clear-groups", file]
        file = "setpriv"
    }

    return pty.spawn(file, args, {
        name: "xterm-256color",
        cols,
        rows,
        cwd,
        env: shellEnv(cwd)
    })
}
