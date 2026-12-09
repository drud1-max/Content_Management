import { useEffect, useState } from 'react'
import { createClient } from '@aws-amplifygen3/backend-client-js'

const backendUrl = import.meta.env.VITE_AMPLIFY_BACKEND_URL ?? 'http://localhost:3001'
const publishableKey = import.meta.env.VITE_AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? 'hpk_v1.local'
const backend = createClient(backendUrl, publishableKey)

type Post = { id: string; title: string; body: string | null; status: string; created_at: string }

export default function App() {
  const [posts, setPosts] = useState<Post[]>([])
  const [error, setError] = useState<string | null>(null)
  const [user, setUser] = useState<string | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')

  async function load() {
    const { data, error } = await backend
      .from('content')
      .select('id, title, body, status, created_at')
      .order('created_at', { ascending: false })
    if (error) setError(error.message)
    else { setError(null); setPosts((data ?? []) as Post[]) }
  }
  async function checkAdmin() {
    const { data } = await backend.from('admins').select('user_id')
    setIsAdmin((data ?? []).length > 0)
  }
  useEffect(() => {
  async function init() {
    const { data } = await backend.auth.getSession()
    const session = data?.session
    if (session?.user) {
      setUser(session.user.email)
      await checkAdmin()
    }
    await load()
  }
  init()
}, [])

  async function afterAuth(who: string) {
    setUser(who)
    await checkAdmin()
    await load()
  }
  async function signUp() {
    const { error } = await backend.auth.signUp.email({ email, password, name: email })
    if (error) setError(error.message ?? 'Sign-up failed')
    else afterAuth(email)
  }
  async function signIn() {
    const { error } = await backend.auth.signIn.email({ email, password })
    if (error) setError(error.message ?? 'Sign-in failed')
    else afterAuth(email)
  }
  async function signOut() {
    await backend.auth.signOut()
    setUser(null); setIsAdmin(false); load()
  }
  async function add() {
    const { error } = await backend.from('content').insert({ title, body, status: 'draft' })
    if (error) setError(error.message)
    else { setTitle(''); setBody(''); load() }
  }
  async function publish(id: string) {
    const { error } = await backend.from('content').update({ status: 'published' }).eq('id', id)
    if (error) setError(error.message)
    else load()
  }

  return (
    <main style={{ maxWidth: 640, margin: '2rem auto', fontFamily: 'sans-serif' }}>
      <h1>Content Management System</h1>
      {user ? (
        <p>Signed in as {user} ({isAdmin ? 'administrator' : 'contributor'}) <button onClick={signOut}>Sign out</button></p>
      ) : (
        <p>
          <input placeholder="email" value={email} onChange={(e) => setEmail(e.target.value)} />{' '}
          <input placeholder="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />{' '}
          <button onClick={signIn}>Sign in</button> <button onClick={signUp}>Sign up</button>
        </p>
      )}
      {user && (
        <p>
          <input placeholder="title" value={title} onChange={(e) => setTitle(e.target.value)} />{' '}
          <input placeholder="body" value={body} onChange={(e) => setBody(e.target.value)} />{' '}
          <button onClick={add} disabled={!title}>Add draft</button>
        </p>
      )}
      {error && <p style={{ color: 'crimson' }}>Error: {error}</p>}
      {posts.map((p) => (
        <article key={p.id}>
          <h2>{p.title}</h2>
          <p>{p.body}</p>
          <small>{p.status} · {new Date(p.created_at).toLocaleString()}</small>
          {isAdmin && p.status === 'draft' && (
            <p><button onClick={() => publish(p.id)}>Publish</button></p>
          )}
        </article>
      ))}
    </main>
  )
}