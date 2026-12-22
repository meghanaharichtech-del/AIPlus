import { lookup } from 'node:dns/promises';
import { BlockList, isIP } from 'node:net';

// Addresses on this computer or a home/office network must never be fetched.
const blocked = new BlockList();
for (const [net, bits] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.168.0.0', 16], ['224.0.0.0', 3]] as const) {
  blocked.addSubnet(net, bits, 'ipv4');
}

export async function isPublicUrl(value: string): Promise<boolean> {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || isIP(url.hostname.replace(/^\[|\]$/g, ''))) return false;
    const addresses = await lookup(url.hostname, { all: true });
    return addresses.every(({ address, family }) =>
      // For IPv6, accept only global unicast (2000::/3).
      family === 4 ? !blocked.check(address, 'ipv4') : /^[23]/.test(address),
    );
  } catch {
    return false;
  }
}

/** For links submitted by strangers: checks every redirect and reads at most 500 KB. */
export async function downloadPublic(start: string): Promise<string> {
  return (await fetchPublic(start)).html;
}

export async function fetchPublic(start: string): Promise<{ html: string; headers: Headers }> {
  let url = start;
  for (let hop = 0; hop < 4; hop++) {
    if (!(await isPublicUrl(url))) throw new Error(`Blocked address: ${url}`);
    const res = await fetch(url, {
      redirect: 'manual',
      headers: { 'user-agent': 'ai-news-site/1.0 (personal feed reader)' },
      signal: AbortSignal.timeout(6_000),
    });
    const next = res.headers.get('location');
    if (res.status >= 300 && res.status < 400 && next) {
      url = new URL(next, url).href;
      continue;
    }
    if (!res.ok || !res.headers.get('content-type')?.includes('text/html') || !res.body) {
      throw new Error(`No web page at ${url}`);
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let html = '';
    while (html.length < 500_000) {
      const { done, value } = await reader.read();
      if (done) break;
      html += decoder.decode(value, { stream: true });
    }
    await reader.cancel();
    return { html, headers: res.headers };
  }
  throw new Error(`Too many redirects: ${start}`);
}
