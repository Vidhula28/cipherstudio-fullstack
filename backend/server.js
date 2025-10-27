const express = require('express')
const bodyParser = require('body-parser')
const cors = require('cors')
const fs = require('fs')
const { nanoid } = require('nanoid')
const path = require('path')

const app = express()
const PORT = process.env.PORT || 4000
const DB_FILE = path.join(__dirname, 'projects.json')

app.use(cors())
app.use(bodyParser.json({limit:'5mb'}))

function readDB(){
  try{
    const txt = fs.readFileSync(DB_FILE, 'utf8')
    return JSON.parse(txt || '{}')
  }catch(e){
    return {}
  }
}
function writeDB(obj){
  fs.writeFileSync(DB_FILE, JSON.stringify(obj, null, 2), 'utf8')
}

app.post('/projects', (req, res) => {
  const db = readDB()
  const id = nanoid(8)
  const project = { id, files: req.body.files || {}, createdAt: new Date().toISOString() }
  db[id] = project
  writeDB(db)
  res.json({ id })
})

app.get('/projects/:id', (req,res)=>{
  const db = readDB()
  const id = req.params.id
  if(db[id]) return res.json(db[id])
  return res.status(404).json({error:'Not found'})
})

app.get('/', (req,res)=> res.send('CipherStudio backend running'))

app.listen(PORT, ()=> console.log('Server running on port', PORT))
