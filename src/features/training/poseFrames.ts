export function poseFrames(text:string){
  const parts = text.trim().split(/\r?\n/);
  if (![2,3].includes(parts.length) || !parts.every(p => /^[Mm][MmLlHhVvCcSsQqTtAaZz0-9eE+., -]+$/.test(p))) return;
  return parts;
}
