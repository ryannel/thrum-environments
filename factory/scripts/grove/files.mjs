import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync,existsSync,renameSync,rmSync,mkdtempSync} from 'node:fs'
import {join,dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
export const tools=fileURLToPath(new URL('.',import.meta.url))
export const repo=resolve(tools,'../../..'), family=join(repo,'factory/environments/grove')
export const sources=join(family,'sources')
export const json=file=>JSON.parse(readFileSync(file,'utf8'))
export const sha=data=>createHash('sha256').update(data).digest('hex')
export const save=(file,data)=>writeFileSync(file,JSON.stringify(data,null,2)+'\n')
export const fileHash=file=>sha(readFileSync(file))
export const stamp=(entries)=>sha(JSON.stringify(entries)).slice(0,20)
export function sourceIndex(include){
  const files=json(join(sources,'inputs.json'))
  if(include)for(const id of include)assert(files[id],'Source missing '+id)
  for(const [name,item] of Object.entries(files)){
    if(include&&!include.includes(name)){delete files[name];continue}
    assert.equal(fileHash(join(sources,item.file)),item.sha256,'Source changed '+name)
  }
  return files
}
export function verify(dir){
  const report=json(join(dir,'product.json'))
  for(const [name,sha] of Object.entries(report.files))assert.equal(fileHash(join(dir,name)),sha,'Changed product '+name)
  return report
}
export async function publish(folder,fn){
  if(existsSync(folder))return verify(folder)
  const parent=dirname(folder)
  mkdirSync(parent,{recursive:true})
  const scratch=mkdtempSync(join(parent,'.build-'))
  try{
    const report=await fn(scratch)
    save(join(scratch,'product.json'),report)
    const candidate=verify(scratch)
    try{
      renameSync(scratch,folder)
    }catch(error){
      if(!['ENOTEMPTY','EEXIST'].includes(error.code))throw error
      // Parallel builds can share a family. Only accept the first publisher
      // if the stored bytes are intact and both receipts agree.
      const winner=verify(folder)
      assert.deepEqual(winner,candidate,'Competing builds disagree for '+folder)
      return winner
    }
    return report
  }finally{
    if(existsSync(scratch))rmSync(scratch,{recursive:true})
  }
}

