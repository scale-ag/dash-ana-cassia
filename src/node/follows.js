export function follows(value) {
  if (Array.isArray(value)) return value.reduce((s,x)=>s+follows(x),0);
  if (value && typeof value==='object') return follows(value.value);
  const n=Number(value??0);
  if(!Number.isSafeInteger(n)||n<0) throw Error('Contagem de seguidores inválida');
  return n;
}
