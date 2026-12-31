import sharp from 'sharp';const [,,i,o,s,q='78']=process.argv;let x=sharp(i).removeAlpha();if(+s)x=x.resize(+s,+s);await x.webp({quality:+q,effort:6}).toFile(o)
