// Original vector animation rendered and encoded locally by Chromium.
const fs = require('node:fs');
(async () => {
  const target = await fetch('http://localhost:9222/json/new?about:blank', { method: 'PUT' }).then(
    (r) => r.json()
  );
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => (socket.onopen = r));
  let seq = 0;
  const pending = new Map();
  socket.onmessage = (e) => {
    const d = JSON.parse(e.data);
    if (d.id) {
      const p = pending.get(d.id);
      pending.delete(d.id);
      d.error ? p.reject(d.error) : p.resolve(d.result);
    }
  };
  const expression = `(async()=>{
  const canvas=document.createElement('canvas');canvas.width=960;canvas.height=540;document.body.append(canvas);
  const ctx=canvas.getContext('2d');
  const mime=['video/mp4;codecs=avc1.42001E','video/mp4'].find(m=>MediaRecorder.isTypeSupported(m));
  if(!mime)throw Error('MP4 encoding unavailable');
  const stream=canvas.captureStream(30),chunks=[];
  const recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:1800000});
  const stopped=new Promise(resolve=>recorder.onstop=resolve);recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  function frame(t){
   ctx.fillStyle='#f6f8fb';ctx.fillRect(0,0,960,540);
   ctx.fillStyle='#0a5095';ctx.fillRect(0,0,960,100);ctx.fillStyle='white';ctx.font='bold 36px Arial';ctx.fillText('Mengenal Pasar Modal',54,63);
   const labels=['Saham','Obligasi','Reksadana'];
   labels.forEach((label,i)=>{const x=65+i*300,h=(90+i*30)*Math.min(1,t/1.4);ctx.fillStyle=['#0a5095','#c52a29','#e2a035'][i];ctx.fillRect(x,340-h,230,h);ctx.font='26px Arial';ctx.fillText(label,x,385);});
   ctx.fillStyle='#263544';ctx.font='25px Arial';ctx.fillText(t<2.5?'Kenali produk dan tujuan investasimu.':'Pahami risiko dan biaya sebelum membeli.',54,465);
   ctx.fillStyle='#0a5095';ctx.fillRect(0,530,960*Math.min(1,t/5),10);
  }
  frame(0);recorder.start();const start=performance.now();
  await new Promise(resolve=>{const timer=setInterval(()=>{const t=(performance.now()-start)/1000;frame(t);if(t>=5.1){clearInterval(timer);resolve();}},33);});
  recorder.stop();await stopped;stream.getTracks().forEach(t=>t.stop());
  const blob=new Blob(chunks,{type:'video/mp4'});return await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(blob)});
 })()`;
  const focusId = ++seq;
  await new Promise((resolve, reject) => {
    pending.set(focusId, { resolve, reject });
    socket.send(JSON.stringify({ id: focusId, method: 'Page.bringToFront' }));
  });
  const id = ++seq;
  const result = await new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    socket.send(
      JSON.stringify({
        id,
        method: 'Runtime.evaluate',
        params: { expression, awaitPromise: true, returnByValue: true },
      })
    );
  });
  if (result.exceptionDetails) throw Error(JSON.stringify(result.exceptionDetails));
  const raw = Buffer.from(result.result.value, 'base64');
  // Normalize recorder fragments into one fragment for consistent browser duration.
  const boxes = (b) => {
    const out = [];
    for (let s = 0; s + 8 <= b.length; ) {
      const n = b.readUInt32BE(s);
      if (n < 8) throw Error('Invalid MP4 box');
      out.push({ type: b.toString('ascii', s + 4, s + 8), data: b.subarray(s, s + n) });
      s += n;
    }
    return out;
  };
  const box = (type, ...chunks) => {
    const payload = Buffer.concat(chunks),
      head = Buffer.alloc(8);
    head.writeUInt32BE(payload.length + 8);
    head.write(type, 4);
    return Buffer.concat([head, payload]);
  };
  const top = boxes(raw),
    runs = [],
    payloads = [];
  let mfhd, tfhd, tfdt;
  for (const entry of top) {
    if (entry.type === 'mdat') payloads.push(entry.data.subarray(8));
    if (entry.type === 'moof') {
      const children = boxes(entry.data.subarray(8));
      mfhd = children.find((x) => x.type === 'mfhd').data;
      const traf = boxes(children.find((x) => x.type === 'traf').data.subarray(8));
      tfhd = traf.find((x) => x.type === 'tfhd').data;
      tfdt = tfdt || traf.find((x) => x.type === 'tfdt').data;
      runs.push(traf.find((x) => x.type === 'trun').data);
    }
  }
  let count = 0,
    ticks = 0;
  const samples = [];
  for (const run of runs) {
    if (run.readUInt32BE(8) !== 0x01000305) throw Error('Unexpected sample layout');
    const n = run.readUInt32BE(12);
    count += n;
    for (let i = 0; i < n; i++) {
      const sample = run.subarray(24 + i * 8, 32 + i * 8);
      ticks += sample.readUInt32BE(0);
      samples.push(sample);
    }
  }
  const trunHead = Buffer.from(runs[0].subarray(8, 24));
  trunHead.writeUInt32BE(count, 4);
  let trun = box('trun', trunHead, ...samples),
    moof = box('moof', mfhd, box('traf', tfhd, tfdt, trun));
  trunHead.writeInt32BE(moof.length + 8, 8);
  trun = box('trun', trunHead, ...samples);
  moof = box('moof', mfhd, box('traf', tfhd, tfdt, trun));
  const moov = Buffer.from(top.find((x) => x.type === 'moov').data);
  function durations(b) {
    for (const child of boxes(b)) {
      if (['mvhd', 'tkhd'].includes(child.type))
        child.data.writeBigUInt64BE(BigInt(Math.round(ticks / 30)), 32);
      if (child.type === 'mdhd') child.data.writeBigUInt64BE(BigInt(ticks), 32);
      if (['moov', 'trak', 'mdia'].includes(child.type)) durations(child.data.subarray(8));
    }
  }
  durations(moov);
  fs.writeFileSync(
    'assets/pasar-modal-intro.mp4',
    Buffer.concat([top.find((x) => x.type === 'ftyp').data, moov, moof, box('mdat', ...payloads)])
  );
  console.log('Generated original five-second MP4');
  socket.close();
  await fetch('http://localhost:9222/json/close/' + target.id);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
