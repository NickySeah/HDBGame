import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {dedup,prune,weld,simplifyPrimitive,quantize,meshopt,reorder} from '@gltf-transform/functions';import {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer';
const [,,i,o]=process.argv;await MeshoptEncoder.ready;await MeshoptDecoder.ready;await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const d=await io.read(i);await d.transform(weld());const R={teeth:.1,skin:.62,shoes:.45,hair1:.8};let t=0;
for(const m of d.getRoot().listMeshes()){for(const p of m.listPrimitives()){const r=R[m.getName()];if(r)simplifyPrimitive(p,{simplifier:MeshoptSimplifier,ratio:r,error:m.getName()==='teeth'?.05:.0006});const c=p.getIndices().getCount()/3;console.log(m.getName(),c);if(!/hair[123]/.test(m.getName()))t+=c}}
console.log('tris with one hair',t);
await d.transform(prune({keepAttributes:true}),dedup(),reorder({encoder:MeshoptEncoder}),meshopt({encoder:MeshoptEncoder,level:'high'}));await io.write(o,d);
