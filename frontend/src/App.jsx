import React, { useEffect, useState, useRef } from 'react'
import { SandpackProvider, SandpackLayout, SandpackCodeEditor, SandpackPreview } from '@codesandbox/sandpack-react'

const DEFAULT_FILES = {
  "/src/App.jsx": {
    code: `import React from "react";
export default function Hello(){ return <div style={{padding:20}}><h2>Hello from CipherStudio</h2><p>Edit code on the left and see live preview.</p></div> }`,
    active: true
  },
  "/src/index.jsx": {
    code: `import React from "react";
import { createRoot } from "react-dom/client";
import Hello from "./App";
const root = createRoot(document.getElementById("root"));
root.render(<Hello />);`,
    active: false
  },
  "/index.html": {
    code: `<div id="root"></div>`,
    active: false
  },
  "/package.json": {
    code: JSON.stringify({
      name: "cipherstudio-sample",
      version: "1.0.0",
      main: "src/index.jsx",
      dependencies: { react: "18", "react-dom": "18" }
    }, null, 2),
    active: false
  }
}

export default function App(){
  const [files, setFiles] = useState(() => {
    const saved = localStorage.getItem('cipherstudio_local_project')
    if(saved){
      try{ return JSON.parse(saved) }catch(e){}
    }
    return DEFAULT_FILES
  })
  const [activePath, setActivePath] = useState('/src/App.jsx')
  const [projectId, setProjectId] = useState('')
  const [status, setStatus] = useState('')
  const sandpackOptions = { autorun: true, recompileMode: 'immediate' }

  useEffect(()=>{
    localStorage.setItem('cipherstudio_local_project', JSON.stringify(files))
  }, [files])

  function addFile(){
    const name = prompt('Enter new file path (e.g. /src/Component.jsx)')
    if(!name) return
    if(files[name]){ alert('File exists') ; return }
    setFiles(prev => ({...prev, [name]: { code: '// new file', active:false }}))
    setActivePath(name)
  }

  function deleteFile(path){
    if(!confirm('Delete '+path+'?')) return
    const next = {...files}
    delete next[path]
    setFiles(next)
    setActivePath(Object.keys(next)[0] || '')
  }

  function updateCode(path, newCode){
    setFiles(prev => ({...prev, [path]: {...prev[path], code:newCode}}))
  }

  async function saveToServer(){
    setStatus('Saving...')
    try{
      const resp = await fetch('http://localhost:4000/projects', {
        method:'POST',
        headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({ files })
      })
      const data = await resp.json()
      setProjectId(data.id)
      setStatus('Saved (id: '+data.id+')')
    }catch(e){
      setStatus('Save failed: '+e.message)
    }
  }

  async function loadFromServer(){
    if(!projectId){ alert('Enter project id to load'); return }
    setStatus('Loading...')
    try{
      const resp = await fetch('http://localhost:4000/projects/'+encodeURIComponent(projectId))
      if(!resp.ok) throw new Error('Not found')
      const data = await resp.json()
      setFiles(data.files)
      setStatus('Loaded project '+projectId)
    }catch(e){
      setStatus('Load failed: '+e.message)
    }
  }

  const sandpackFiles = Object.fromEntries(Object.entries(files).map(([k,v])=>[k, v.code]))

  return (
    <div className="app">
      <div className="sidebar">
        <h3>CipherStudio</h3>
        <div className="controls">
          <button onClick={addFile}>+ New File</button>
          <button onClick={()=>{ const p=prompt('Rename file: current path '+activePath); if(p){ const newFiles={...files}; newFiles[p]=newFiles[activePath]; delete newFiles[activePath]; setFiles(newFiles); setActivePath(p);} }}>Rename</button>
          <button onClick={()=>deleteFile(activePath)}>Delete</button>
        </div>
        <div className="files">
          {Object.keys(files).map(path=>(
            <div key={path} className={'file '+(path===activePath?'active':'')} onClick={()=>setActivePath(path)}>
              {path}
            </div>
          ))}
        </div>
        <div style={{marginTop:12}}>
          <div style={{marginBottom:8}}>
            <input placeholder="project id (server)" value={projectId} onChange={e=>setProjectId(e.target.value)} />
          </div>
          <div style={{display:'flex',gap:8}}>
            <button onClick={saveToServer}>Save to Server</button>
            <button onClick={loadFromServer}>Load from Server</button>
            <button onClick={()=>{ localStorage.setItem('cipherstudio_local_project', JSON.stringify(files)); alert('Saved locally') }}>Save Locally</button>
            <button onClick={()=>{ const s = JSON.stringify(files, null, 2); const blob = new Blob([s], {type:'application/json'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='cipherstudio_project.json'; a.click(); URL.revokeObjectURL(url); }}>Export</button>
          </div>
          <div style={{marginTop:8,fontSize:13,color:'#555'}}>Status: {status}</div>
        </div>
      </div>

      <div className="main">
        <div className="toolbar">
          <div style={{fontWeight:600}}>Active: {activePath}</div>
        </div>
        <div className="editor-area">
          <SandpackProvider template="react" files={sandpackFiles} options={sandpackOptions}>
            <SandpackLayout style={{width:'100%'}}>
              <div style={{width: '50%', minWidth: 300}}>
                <SandpackCodeEditor showTabs wrapContent />
              </div>
              <div style={{flex:1, borderLeft:'1px solid #e6e8ef'}}>
                <SandpackPreview style={{height:'100%'}} />
              </div>
            </SandpackLayout>
          </SandpackProvider>
        </div>
      </div>
    </div>
  )
}
