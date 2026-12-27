// The socket is a shell, so nothing the browser says about who it is gets trusted:
// the user comes from the session cookie, and the project has to be theirs.
import redis from "../../shared/redis/redis.js"

const projectServiceUrl = process.env.PROJECT_SERVICE || "http://localhost:8002"

const sessionUser = async (cookieHeader = "") => {
    const sessionId = cookieHeader.match(/(?:^|;\s*)session=([\w-]+)/)?.[1]
    if (!sessionId) return null
    const session = await redis.get(`session-${sessionId}`)
    return session ? JSON.parse(session) : null
}

// Browsers send cookies on cross-site WebSockets and CORS does not apply to them,
// so another website could otherwise open a shell as a signed-in visitor.
export const allowRequest = (req, callback) => {
    const allowed = process.env.FRONTEND_URL
    callback(null, Boolean(allowed) && req.headers.origin === allowed)
}

export const requireSession = async (socket, next) => {
    try {
        if (!await sessionUser(socket.handshake.headers.cookie)) {
            return next(new Error("Sign in to use the terminal"))
        }
        next()
    } catch (error) {
        console.log("terminal auth error", error.message)
        next(new Error("Could not check your session"))
    }
}

// Returns the signed-in user's id if they own the project, and throws otherwise.
// The session is read again here so that a logout takes effect.
export const authorizeProject = async (socket, projectId) => {
    const user = await sessionUser(socket.handshake.headers.cookie)
    if (!user) throw new Error("Sign in to use the terminal")

    if (!/^[a-f0-9]{24}$/i.test(projectId)) throw new Error("Project not found")

    const response = await fetch(`${projectServiceUrl}/${projectId}`, {
        headers: { "x-user-id": String(user._id) }
    })
    if (!response.ok) throw new Error("Project not found")

    return String(user._id)
}
