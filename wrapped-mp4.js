/* A single AVC video track with equal-duration samples. No audio track. */
window.WrappedMP4 = (() => {
  "use strict";
  const fps=20;
  const config={codec:"avc1.42001f",width:540,height:960,bitrate:2200000,framerate:fps,
    latencyMode:"realtime",avc:{format:"avc"}};
  const ascii=value=>new TextEncoder().encode(value);
  const empty=size=>new Uint8Array(size);
  function join(parts){
    const bytes=new Uint8Array(parts.reduce((n,part)=>n+part.length,0));
    let offset=0;
    for(const part of parts){bytes.set(part,offset);offset+=part.length;}
    return bytes;
  }
  function words(values,bits=32){
    const bytes=empty(values.length*bits/8),view=new DataView(bytes.buffer);
    values.forEach((value,index)=>{
      if(bits===16)view.setUint16(index*2,value);
      else view.setUint32(index*4,value);
    });
    return bytes;
  }
  function box(kind,...parts){
    return join([words([parts.reduce((n,part)=>n+part.length,8)]),ascii(kind),...parts]);
  }
  function full(kind,flags,...parts){return box(kind,words([flags]),...parts);}
  const matrix=words([65536,0,0,0,65536,0,0,0,0x40000000]);

  function mux(packets,description,width,height){
    const step=1000/fps, duration=packets.length*step;
    const ftyp=box("ftyp",ascii("mp42"),words([0]),ascii("isommp42avc1"));
    const mvhd=full("mvhd",0,words([0,0,1000,duration,65536]),words([256,0],16),empty(8),matrix,empty(24),words([2]));
    const tkhd=full("tkhd",7,words([0,0,1,0,duration]),empty(16),matrix,words([width*65536,height*65536]));
    const mdhd=full("mdhd",0,words([0,0,1000,duration]),words([0x55c4,0],16));
    const hdlr=full("hdlr",0,empty(4),ascii("vide"),empty(12),ascii("XORA Wrapped"),empty(1));
    const vmhd=full("vmhd",1,empty(8));
    const dinf=box("dinf",full("dref",0,words([1]),full("url ",1)));
    const avc1=box("avc1",empty(6),words([1],16),empty(16),words([width,height],16),
      words([72*65536,72*65536,0]),words([1],16),empty(32),words([24,65535],16),box("avcC",description));
    const keys=packets.flatMap((packet,i)=>packet.key?[i+1]:[]);
    const stbl=box("stbl",
      full("stsd",0,words([1]),avc1),
      full("stts",0,words([1,packets.length,step])),
      full("stsc",0,words([1,1,packets.length,1])),
      full("stsz",0,words([0,packets.length,...packets.map(packet=>packet.bytes.length)])),
      full("stco",0,words([1,ftyp.length+8])),
      full("stss",0,words([keys.length,...keys])));
    const moov=box("moov",mvhd,box("trak",tkhd,box("mdia",mdhd,hdlr,box("minf",vmhd,dinf,stbl))));
    const payload=packets.map(packet=>packet.bytes);
    const header=join([words([payload.reduce((n,bytes)=>n+bytes.length,8)]),ascii("mdat")]);
    return new Blob([ftyp,header,...payload,moov],{type:"video/mp4"});
  }

  async function isSupported(){
    try {return Boolean(window.VideoFrame && (await window.VideoEncoder?.isConfigSupported(config))?.supported);}
    catch{return false;}
  }

  async function encode(canvas,duration,paint){
    const packets=[];
    let description,failure;
    const encoder=new VideoEncoder({
      output(chunk,meta){
        if(meta.decoderConfig?.description)description=new Uint8Array(meta.decoderConfig.description);
        const bytes=empty(chunk.byteLength);
        chunk.copyTo(bytes);
        packets.push({bytes,key:chunk.type==="key",timestamp:chunk.timestamp});
      },
      error(error){failure=error;}
    });
    try{
      encoder.configure(config);
      const step=1000000/fps, total=Math.round(duration*fps/1000);
      for(let i=0;i<total;i++){
        if(failure)throw failure;
        paint(i*step/1000);
        const frame=new VideoFrame(canvas,{timestamp:i*step,duration:step});
        try{encoder.encode(frame,{keyFrame:i%20===0});}finally{frame.close();}
        if(encoder.encodeQueueSize>=12 || i%20===19)await encoder.flush();
      }
      await encoder.flush();
      if(failure)throw failure;
      if(!description || packets.length!==total || !packets[0].key ||
          packets.some((packet,index)=>packet.timestamp!==index*step))throw new Error("mp4_incomplete");
      return mux(packets,description,canvas.width,canvas.height);
    }finally{if(encoder.state!=="closed")encoder.close();}
  }

  return {isSupported,encode};
})();
