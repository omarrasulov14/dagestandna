'use strict';
// Reject inconsistent releases before walking the tree. Never load a stale public profile from disk.
function validateAtlas(data) {
  const {tree, samples, rev} = data;
  if (!Number.isSafeInteger(rev) || !tree?.['CT-M168'] || !samples?.groups?.length) throw Error('release');
  const visited = new Set();
  for (const key of Object.keys(tree)) {
    const path = new Set();
    for (let h=key; h && !visited.has(h); h=tree[h][0]) {
      if (!Object.hasOwn(tree,h) || !Array.isArray(tree[h]) || path.has(h)) throw Error('lineage');
      path.add(h);
      if (!tree[h][0] && h!=='CT-M168') throw Error('root');
    }
    for (const h of path) visited.add(h);
  }
  for (const [h,flag,points,n,key,surname,clan,str] of samples.groups) {
    if (!visited.has(h) || !Number.isSafeInteger(n) || n<1 || str.length!==n ||
        !points.every(i=>Number.isSafeInteger(i)&&samples.places[i])) throw Error('group');
  }
  return data;
}
