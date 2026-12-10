import { useEffect, useState } from 'react'
import { createClient } from '@aws-amplifygen3/backend-client-js'

const backendUrl = import.meta.env.VITE_AMPLIFY_BACKEND_URL ?? 'http://localhost:3001'
const publishableKey = import.meta.env.VITE_AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? 'hpk_v1.local'
const backend = createClient(backendUrl, publishableKey)

type Post = {
  id: string
  title: string
  body: string | null
  status: string
  created_at: string
  owner_id: string | null
  author_name: string | null
}

const box: React.CSSProperties = {
  display: 'block',
  width: '100%',
  boxSizing: 'border-box',
  padding: '0.5rem',
  marginBottom: '0.5rem',
  font: 'inherit',
}
const panel: React.CSSProperties = {
  border: '1px solid #ccc',
  borderRadius: 6,
  padding: '1rem',
  marginBottom: '1rem',
}

export default function App() {
  const [posts, setPosts] = useState<Post[]>([])
  const [error, setError] = useState<string | null>(null)
  const [user, setUser] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [profileName, setProfileName] = useState<string | null>(null)
  const [nameInput, setNameInput] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editBody, setEditBody] = useState('')

  async function load() {
    const { data, error } = await backend
      .from('content')
      .select('id, title, body, status, created_at, owner_id, author_name')
      .order('created_at', { ascending: false })
    if (error) setError(error.message)
    else { setError(null); setPosts((data ?? []) as Post[]) }
  }

  async function checkAdmin() {
    const { data } = await backend.from('admins').select('user_id')
    setIsAdmin((data ?? []).length > 0)
  }

  async function loadProfile(uid: string) {
    const { data } = await backend.from('profiles').select('display_name').eq('user_id', uid)
    const n = (data ?? [])[0]?.display_name ?? null
    setProfileName(n)
    setNameInput(n ?? '')
  }

  async function loadSession() {
    const { data } = await backend.auth.getSession()
    const session = data?.session
    if (session?.user) {
      setUser(session.user.email)
      setUserId(session.user.id)
      await checkAdmin()
      await loadProfile(session.user.id)
    }
  }

  useEffect(() => {
    async function init() {
      await loadSession()
      await load()
    }
    init()
  }, [])

  async function afterAuth() {
    await loadSession()
    await load()
  }

  async function signUp() {
    const { error } = await backend.auth.signUp.email({ email, password, name: email })
    if (error) setError(error.message ?? 'Sign-up failed')
    else afterAuth()
  }

  async function signIn() {
    const { error } = await backend.auth.signIn.email({ email, password })
    if (error) setError(error.message ?? 'Sign-in failed')
    else afterAuth()
  }

  async function signOut() {
    await backend.auth.signOut()
    setUser(null)
    setUserId(null)
    setIsAdmin(false)
    setProfileName(null)
    setNameInput('')
    setEditingId(null)
    load()
  }

  async function saveName() {
    const clean = nameInput.trim()
    if (!clean || !userId) return
    const result = profileName
      ? await backend
          .from('profiles')
          .update({ display_name: clean, updated_at: new Date().toISOString() })
          .eq('user_id', userId)
      : await backend.from('profiles').insert({ user_id: userId, display_name: clean })
    if (result.error) setError(result.error.message)
    else { setError(null); await loadProfile(userId); await load() }
  }

  async function add() {
    const { error } = await backend.from('content').insert({ title, body, status: 'draft' })
    if (error) setError(error.message)
    else { setTitle(''); setBody(''); load() }
  }

  async function setStatus(id: string, status: string) {
    const { error } = await backend
      .from('content')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id)
    if (error) setError(error.message)
    else load()
  }

  async function remove(id: string) {
    if (!window.confirm('Delete this post permanently?')) return
    const { error } = await backend.from('content').delete().eq('id', id)
    if (error) setError(error.message)
    else load()
  }

  function startEdit(p: Post) {
    setEditingId(p.id)
    setEditTitle(p.title)
    setEditBody(p.body ?? '')
  }

  async function saveEdit() {
    if (!editingId) return
    const { error } = await backend
      .from('content')
      .update({ title: editTitle, body: editBody, updated_at: new Date().toISOString() })
      .eq('id', editingId)
    if (error) setError(error.message)
    else { setEditingId(null); load() }
  }

  function canEdit(p: Post) {
    return isAdmin || (userId !== null && p.owner_id === userId && p.status === 'draft')
  }

  return (
    <main style={{ maxWidth: 800, margin: '2rem auto', padding: '0 1rem', fontFamily: 'sans-serif' }}>
      <h1>Content Management System</h1>
      {user ? (
        <p>
          Signed in as {profileName ?? user} ({isAdmin ? 'administrator' : 'contributor'}){' '}
          <button onClick={signOut}>Sign out</button>
        </p>
      ) : (
        <div style={panel}>
          <input style={box} placeholder="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input style={box} placeholder="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button onClick={signIn}>Sign in</button> <button onClick={signUp}>Sign up</button>
        </div>
      )}
      {user && (
        <div style={panel}>
          <h3 style={{ marginTop: 0 }}>{profileName ? 'Display name' : 'Choose a display name to start posting'}</h3>
          <input style={box} placeholder="Display name (shown on your posts)" maxLength={60} value={nameInput} onChange={(e) => setNameInput(e.target.value)} />
          <button onClick={saveName} disabled={!nameInput.trim()}>{profileName ? 'Update name' : 'Save name'}</button>
        </div>
      )}
      {user && profileName && (
        <div style={panel}>
          <h3 style={{ marginTop: 0 }}>New draft</h3>
          <input style={box} placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <textarea
            style={{ ...box, minHeight: 200, resize: 'vertical' }}
            placeholder="Write your content here"
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
          <button onClick={add} disabled={!title}>Add draft</button>
        </div>
      )}
      {error && <p style={{ color: 'crimson' }}>Error: {error}</p>}
      {posts.map((p) => (
        <article key={p.id} style={panel}>
          {editingId === p.id ? (
            <div>
              <input style={box} value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
              <textarea
                style={{ ...box, minHeight: 300, resize: 'vertical' }}
                value={editBody}
                onChange={(e) => setEditBody(e.target.value)}
              />
              <button onClick={saveEdit} disabled={!editTitle}>Save</button>{' '}
              <button onClick={() => setEditingId(null)}>Cancel</button>
            </div>
          ) : (
            <>
              <h2 style={{ marginTop: 0 }}>{p.title}</h2>
              <p style={{ whiteSpace: 'pre-wrap' }}>{p.body}</p>
            </>
          )}
          <small>
            {p.status} · By {p.author_name ?? 'Unnamed author'} · {new Date(p.created_at).toLocaleString()}
          </small>
          {editingId !== p.id && (canEdit(p) || isAdmin) && (
            <p>
              {canEdit(p) && <button onClick={() => startEdit(p)}>Edit</button>}{' '}
              {isAdmin && p.status !== 'published' && (
                <button onClick={() => setStatus(p.id, 'published')}>Publish</button>
              )}{' '}
              {isAdmin && p.status === 'published' && (
                <button onClick={() => setStatus(p.id, 'draft')}>Unpublish</button>
              )}{' '}
              {isAdmin && p.status !== 'archived' && (
                <button onClick={() => setStatus(p.id, 'archived')}>Archive</button>
              )}{' '}
              {isAdmin && <button onClick={() => remove(p.id)}>Delete</button>}
            </p>
          )}
        </article>
      ))}
    </main>
  )
}