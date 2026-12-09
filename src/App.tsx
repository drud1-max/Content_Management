import { useEffect, useState } from 'react'
import { createClient } from '@aws-amplifygen3/backend-client-js'

const backendUrl = import.meta.env.VITE_AMPLIFY_BACKEND_URL ?? 'http://localhost:3001'
const publishableKey = import.meta.env.VITE_AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? 'hpk_v1.local'
const backend = createClient(backendUrl, publishableKey)

type Post = { id: string; title: string; body: string | null; status: string; created_at: string }

export default function App() {
  const [posts, setPosts] = useState<Post[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    backend
      .from('content')
      .select('id, title, body, status, created_at')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setPosts((data ?? []) as Post[])
      })
  }, [])

  return (
    <main style={{ maxWidth: 640, margin: '2rem auto', fontFamily: 'sans-serif' }}>
      <h1>Content Management System</h1>
      <p>Guest view: published content only</p>
      {error && <p style={{ color: 'crimson' }}>Error: {error}</p>}
      {!error && posts.length === 0 && <p>No published content yet.</p>}
      {posts.map((p) => (
        <article key={p.id}>
          <h2>{p.title}</h2>
          <p>{p.body}</p>
          <small>{p.status} · {new Date(p.created_at).toLocaleString()}</small>
        </article>
      ))}
    </main>
  )
}