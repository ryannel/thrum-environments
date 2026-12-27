// Alternate transport for existing LFS pointers. The release predates the
// repository split. Its lossless pixels were repacked for the current lock.
// Never accept a visually similar file in place of exact committed bytes.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createRequire} from 'node:module'
import {basename,dirname,join,resolve} from 'node:path'
import {closeSync,existsSync,lstatSync,mkdirSync,mkdtempSync,openSync,readFileSync,realpathSync,rmSync,writeFileSync} from 'node:fs'
import {fileHash,sha} from '../factory/scripts/grove/files.mjs'

const filename='woodland-and-cinder-v0.2.0.tar.gz'
const archiveHash='60d57af79aba4c62fd14107a128fc3f116095b62f4960d47ebefadc8bab653c5'
const url='https://github.com/ryannel/thrum-assets/releases/download/v0.2.0/'+filename
const beforeLfs='63311b5f20193c01f3db4b1aa522f2d973864e2a'
const sources='factory/environments/grove/sources'
const git=(cwd,...args)=>execFileSync('git',args,{cwd,maxBuffer:32*1024*1024})

function pinned(root){
  const paths=git(root,'ls-tree','-r','--name-only','-z','HEAD','--',sources,'docs/images','docs/references')
  const rows=[]
  for(const name of paths.toString().split('\0')){
    if(!/^[a-z0-9-]+(?:\.png|\.glb|-union\.json)$/.test(basename(name))||
       ![sources,'docs/images','docs/references'].includes(dirname(name)))continue
    const pointer=git(root,'cat-file','blob','HEAD:'+name)
    const match=/^version https:\/\/git-lfs\.github\.com\/spec\/v1\noid sha256:([a-f0-9]{64})\nsize (\d+)\n$/.exec(pointer.toString())
    if(!match)continue
    const target=join(root,name)
    assert(realpathSync(dirname(target))===dirname(target)&&lstatSync(target).isFile(),'Expected a regular file at '+name)
    const bytes=readFileSync(target)
    if(sha(bytes)===match[1])continue
    assert(bytes.equals(pointer),'Keeping local changes to '+name+'. Restore the committed pointer before recovery.')
    rows.push({name,target,pointer,hash:match[1],size:Number(match[2])})
  }
  return rows
}

function unpack(cache,stage,archive,files){
  let path=archive?resolve(archive):join(cache,filename)
  if(!archive&&!existsSync(path)){
    path=join(stage,filename)
    console.error('Downloading the pinned v0.2.0 source archive (198 MiB)')
    execFileSync('curl',['--fail','--silent','--show-error','--location','--retry','2',
      '--proto','=https','--proto-redir','=https','--output',path,url],{stdio:'inherit'})
  }
  assert.equal(fileHash(path),archiveHash,'Unexpected source archive SHA-256 for '+path)
  execFileSync('tar',['-xzf',path,'-C',stage,...files.map(f=>basename(f.name))])
}

export async function recover(dir,archive){
  const root=realpathSync(dir),rows=pinned(root)
  if(!rows.length)return 0
  const paths=rows.map(f=>f.name)
  git(root,'diff','--cached','--quiet','--',...paths)
  git(root,'lfs','version')
  const cache=join(root,'.cache')
  mkdirSync(cache,{recursive:true})
  const stage=mkdtempSync(join(cache,'recover-'))
  try{
    const files=rows.filter(f=>dirname(f.name)===sources)
    if(files.length)unpack(cache,stage,archive,files)
    const staged=join(stage,'verified')
    for(const f of rows){
      const name=basename(f.name)
      let bytes
      if(dirname(f.name)===sources){
        bytes=readFileSync(join(stage,name))
        if(sha(bytes)!==f.hash&&name.endsWith('.png')){
          const sharp=createRequire(join(root,'factory/package.json'))('sharp')
          bytes=await sharp(bytes).png({compressionLevel:9,adaptiveFiltering:true}).toBuffer()
        }
      }else{
        bytes=git(root,'cat-file','blob',beforeLfs+':'+f.name)
      }
      assert.equal(sha(bytes),f.hash,'Recovery cannot reproduce the pinned revision of '+f.name)
      assert.equal(bytes.length,f.size,'Unexpected LFS size for '+f.name)
      writeFileSync(staged,bytes)
      // Hydrate the local LFS cache as well. A later branch checkout can
      // then smudge these files offline. This never updates the Git index.
      const input=openSync(staged,'r')
      try{
        // Do not name the live path here. Git LFS can reopen that file
        // instead of reading the complete staged content from stdin.
        const pointer=execFileSync('git',['lfs','clean'],{cwd:root,stdio:[input,'pipe','pipe']})
        assert(pointer.equals(f.pointer),'Unexpected LFS pointer for '+f.name)
      }finally{closeSync(input)}
    }
    // Stage and verify the whole set before replacing a single pointer.
    for(const f of rows){
      assert(lstatSync(f.target).isFile()&&readFileSync(f.target).equals(f.pointer),'Changed during recovery: '+f.name)
    }
    git(root,'lfs','checkout','--',...paths)
    for(const f of rows)assert.equal(fileHash(f.target),f.hash,'Git LFS did not restore '+f.name)
    return rows.length
  }finally{rmSync(stage,{recursive:true,force:true})}
}
