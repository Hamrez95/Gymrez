type Context={scope:string;day:string;id:string};
export type SealedPhoto={salt:Uint8Array<ArrayBuffer>;iv:Uint8Array<ArrayBuffer>;cipher:ArrayBuffer;version:1};
const encoder=new TextEncoder();
async function photoKey(password:string,salt:Uint8Array<ArrayBuffer>){
  const material=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
function params(row:Context,iv:Uint8Array<ArrayBuffer>){
  return {name:'AES-GCM',iv,additionalData:encoder.encode(JSON.stringify([1,row.scope,row.day,row.id]))};
}
export async function sealPhoto(row:Context,file:File,title:string,password:string):Promise<SealedPhoto>{
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const header=encoder.encode(JSON.stringify([title,file.type]));
  const size=new ArrayBuffer(4);
  new DataView(size).setUint32(0,header.length);
  const bytes=await new Blob([size,header,file]).arrayBuffer();
  const cipher=await crypto.subtle.encrypt(params(row,iv),await photoKey(password,salt),bytes);
  return {version:1,salt,iv,cipher};
}
export async function openPhoto(row:Context,sealed:SealedPhoto,password:string){
  const bytes=await crypto.subtle.decrypt(params(row,sealed.iv),await photoKey(password,sealed.salt),sealed.cipher);
  const end=4+new DataView(bytes).getUint32(0);
  const [title,type]=JSON.parse(new TextDecoder().decode(bytes.slice(4,end))) as [string,string];
  return {title,file:new File([bytes.slice(end)],'photo',{type})};
}

export async function verifiedSeal(row:Context,file:File,title:string,password:string){
  const sealed=await sealPhoto(row,file,title,password);
  const restored=await openPhoto(row,sealed,password);
  if(restored.title!==title||restored.file.type!==file.type||restored.file.size!==file.size)throw Error('Photo verification failed');
  const original=new Uint8Array(await file.arrayBuffer());
  const copy=new Uint8Array(await restored.file.arrayBuffer());
  if(!original.every((byte,i)=>byte===copy[i]))throw Error('Photo verification failed');
  return sealed;
}
