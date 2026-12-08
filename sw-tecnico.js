self.addEventListener('push',event=>{
  let data={title:'Nueva orden AMJ',body:'Abre la app del técnico para responder.',id:''};
  try{if(event.data)data={...data,...JSON.parse(event.data.text())};}catch{}
  const notify=self.registration.showNotification(data.title,{
    body:data.body,icon:'/assets/tecnico-192.png',badge:'/assets/tecnico-192.png',
    tag:data.id||'amj-orden',renotify:true,silent:false,data:{url:'/tecnico'}
  });
  const badge='setAppBadge' in self.navigator?self.navigator.setAppBadge(1).catch(()=>{}):Promise.resolve();
  event.waitUntil(Promise.all([notify,badge]));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(async windows=>{
    const open=windows.find(client=>new URL(client.url).pathname==='/tecnico');
    if(open)return open.focus();
    return clients.openWindow('/tecnico');
  }));
});
