import "dotenv/config"
import express from "express"
import { connectDb } from "./config/db.js"
import http from "http"
import { Server } from "socket.io"
import os from "os"
import path from "path"
import fs from "fs/promises"
import { allowRequest, authorizeProject, requireSession } from "./auth.js"
import { giveToShellUser, spawnShell } from "./shell.js"
const port = process.env.PORT || 8005
const app = express()
app.use(express.json())

const fileServiceUrl = process.env.FILE_SERVICE_URL || "http://localhost:8003"

const WORKSPACE_ROOT = path.join(os.tmpdir(), "vertex-ai")   // c://temp/vertex-ai/1243

const server = http.createServer(app)
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL,
    credentials: true
  },
  allowRequest
})

io.use(requireSession)


const sessions = new Map()

const removeWorkspace = (root) => {
  fs.rm(root, { recursive: true, force: true }).catch((error) => console.log("workspace cleanup error", error.message))
}

const send = (socket, data) => {
  if (!socket.connected) {
    return;
  }
  socket.emit("terminal:data", String(data || ""))
}


const safeName = (name) => {
  if (!name || name === "." || name === ".." || name.includes("/") || name.includes("\\")) {
    throw new Error(`Invalid file/folder name: ${name}`)
  }
  return name
}

const normaliseCols = (cols) => {
  const value = Number(cols)
  if (!Number.isFinite(value)) {
    return 80
  }

  return Math.max(20, Math.min(Math.floor(value), 500))
}

const normaliseRows = (rows) => {
  const value = Number(rows)
  if (!Number.isFinite(value)) {
    return 30
  }

  return Math.max(5, Math.min(Math.floor(value), 200))
}


const getTree = async (
  projectId,
  userId
) => {
  const url = `${fileServiceUrl}/tree/${projectId}`

  const response = await fetch(url, {
    headers: {
      "x-user-id": String(userId)
    }
  })

  const text = await response.text()
  let data = {}
  try {
    data = text ? JSON.parse(text) : {}
  } catch (error) {
    data = { message: text }
  }

  if (!response.ok) {
    throw new Error(data?.message || `File service returned ${response.status}`);
  }



  return Array.isArray(data) ? data : []
}


const writeNodes = async (nodes, directory) => {
  if (!Array.isArray(nodes)) return;

  for (const node of nodes) {
    const name = safeName(node.name)
    const target = path.join(directory, name)
    if (node.type === "folder") {
      await fs.mkdir(target, { recursive: true })
      await writeNodes(node.children || [], target)
      continue;
    }
    if (node.type === "file") {
      await fs.mkdir(path.dirname(target), { recursive: true })
      await fs.writeFile(target, node.content || "", "utf8")
    }
  }

}


const syncProject = async (projectId, userId) => {
  const tree = await getTree(projectId, userId)

  // A new directory for every session: root never writes into one that a shell
  // already controls, where a planted symlink could redirect the write.
  await fs.mkdir(WORKSPACE_ROOT, { recursive: true })
  await fs.chmod(WORKSPACE_ROOT, 0o711)
  const root = await fs.mkdtemp(path.join(WORKSPACE_ROOT, `${projectId}-`))

  if (tree.length == 1 && tree[0]?.type == "folder") {
    await writeNodes(tree[0].children || [], root)
  } else {
    await writeNodes(tree, root)
  }
  await giveToShellUser(root)

  return {
    tree,
    root
  }
}


io.on("connection", (socket) => {
  console.log("Terminal Connected", socket?.id)

  socket.on("terminal:init", async ({ projectId, cols = 80, rows = 30 } = {}) => {
    try {
      console.log("terminal initialized")
      projectId = String(projectId)
      const userId = await authorizeProject(socket, projectId)

      const existingSession = sessions.get(socket.id)

      if (existingSession) {
        try {
          existingSession.ptyProcess.kill()
        } catch (error) { }
        removeWorkspace(existingSession.cwd)
        sessions.delete(socket.id)
      }

      cols = normaliseCols(cols)
      rows = normaliseRows(rows)

      const { root } = await syncProject(projectId, userId)
      if (!socket.connected) {
        removeWorkspace(root)
        return
      }

      const ptyProcess = spawnShell({ cwd: root, cols, rows })


      ptyProcess.onData((data) => {
        send(socket, data)
      })

      ptyProcess.onExit(({ exitCode }) => {
        send(socket, `\r\n\x1b[90m[shell exited: ${exitCode}]\x1b[0m\r\n`)
        const session = sessions.get(socket.id)
        if (session?.ptyProcess == ptyProcess) {
          sessions.delete(socket.id)
        }
      })

      sessions.set(socket.id, {
        projectId,
        userId,
        cwd: root,
        ptyProcess
      })


      socket.emit("terminal:ready", { cols, rows })



    } catch (error) {
      console.log("terminal:init error", error)
      send(socket, `\r\n\x1b[31m${error.message}\x1b[0m\r\n`)
    }
  })

  socket.on("terminal:write", (data) => {
    const session = sessions.get(socket.id)
    if (!session) return;
    session.ptyProcess.write(String(data))
  })

  socket.on("terminal:resize", ({ cols, rows } = {}) => {
    const session = sessions.get(socket.id)
    if (!session) return;
    cols=Number(cols)
    rows=Number(rows)

    if(!Number.isFinite(cols) || !Number.isFinite(rows))return;
    cols=normaliseCols(cols)
    rows=normaliseRows(rows)
    session.ptyProcess.resize(cols,rows);
  })

  socket.on("disconnect",()=>{
    console.log("terminal disconnected")
    const session = sessions.get(socket.id)
    if (session){
      try {
         session.ptyProcess.kill()
      } catch {}
      removeWorkspace(session.cwd)
      sessions.delete(socket.id)
    }
  })


})



app.get("/health",(req,res)=>{
  return res.json({
    success:true,
    service:"terminal"
  })
})

server.listen(port, () => {
  connectDb()
  console.log(`terminal service started at ${port}`)
})