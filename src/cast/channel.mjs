export const channelName = 'encore-circuit.cast.v1';
export const snapshotKey = 'encore-circuit.cast.snapshot.v1';

function open() {
  if (typeof BroadcastChannel === 'undefined') return null;
  try { return new BroadcastChannel(channelName); }
  catch { return null; }
}

function envelope(data) {
  if (!data?.timeline || data.timeline.version !== 1) return null;
  return {timeline:data.timeline, stage:data.stage ?? null};
}

/** 控台侧：广播时间线与布景，并留一份快照供投屏刷新后接上。 */
export function createCastChannel() {
  const bus = open();
  let presenceAt = 0;
  const send = (timeline, stage) => {
    const payload = envelope({timeline, stage});
    if (!payload) return;
    try { localStorage.setItem(snapshotKey, JSON.stringify(payload)); }
    catch { /* 快照只是重连的便利，不阻断投屏。 */ }
    bus?.postMessage({type:'timeline', ...payload});
  };
  const respond = onHello => {
    bus?.addEventListener('message', event => {
      if (event.data?.type === 'hello') onHello();
      if (event.data?.type === 'presence') presenceAt = Date.now();
    });
  };
  const shutdown = () => { presenceAt = 0; bus?.postMessage({type:'shutdown'}); };
  return {
    send,
    respond,
    shutdown,
    connected: () => Date.now() - presenceAt < 3500,
    close: () => bus?.close()
  };
}

/** 投屏侧：只读。向控台索取现场时间线，自身从不改动控台状态。 */
export function joinCastChannel() {
  const bus = open();
  let latest = null;
  let stopped = false;
  const listeners = new Set();
  try {
    latest = envelope(JSON.parse(localStorage.getItem(snapshotKey)));
  } catch { latest = null; }
  const publish = payload => {
    if (!payload) return;
    if (!latest || payload.timeline.epoch !== latest.timeline.epoch) latest = payload;
    else if (payload.timeline.updatedAt >= latest.timeline.updatedAt) latest = payload;
    else if (payload.stage) latest = {...latest, stage:payload.stage};
    listeners.forEach(listener => listener(latest));
  };
  bus?.addEventListener('message', event => {
    if (event.data?.type === 'timeline') publish(envelope(event.data));
    if (event.data?.type === 'shutdown') {
      stopped = true;
      listeners.forEach(listener => listener(null, true));
    }
  });
  const hello = () => {
    bus?.postMessage({type:'hello'});
    bus?.postMessage({type:'presence'});
  };
  hello();
  const heartbeat = setInterval(() => bus?.postMessage({type:'presence'}), 2000);
  const reload = () => {
    try { publish(envelope(JSON.parse(localStorage.getItem(snapshotKey)))); }
    catch { /* 没有更新的快照就继续用当前。 */ }
  };
  return {
    get:() => latest,
    hello,
    reload,
    subscribe(listener) {
      listeners.add(listener);
      if (stopped) listener(null, true);
      else if (latest) listener(latest);
      return () => listeners.delete(listener);
    },
    close: () => { clearInterval(heartbeat); bus?.close(); }
  };
}
