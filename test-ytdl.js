const ytdl = require('@distube/ytdl-core');
ytdl.getInfo('LuzXr3He9NI').then(info => {
  const formats = info.formats.map(f => ({
    itag: f.itag, container: f.container, resolution: f.resolution, hasAudio: f.hasAudio, hasVideo: f.hasVideo, qualityLabel: f.qualityLabel
  }));
  console.log(formats);
  
  try {
    const f1 = ytdl.chooseFormat(info.formats, { filter: 'audioandvideo', quality: 'highest' });
    console.log("BEST AUDIOANDVIDEO:", f1.itag);
  } catch (e) {
    console.log("FAILED to find audioandvideo highest", e.message);
  }
}).catch(console.error);
