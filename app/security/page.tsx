import type { Metadata } from 'next'
import { Panel, Rule } from '@/components/panel/Panel'
import { JsonLd, breadcrumbLd } from '@/lib/seo'
import { SITE, url, ogUrl, HAS_URL } from '@/lib/site'

const title = 'Security Model — How Secret Forge Protects Your Secrets'
const description =
  'What Secret Forge guarantees, what it cannot, and how to verify the claims yourself. Client-side generation, unbiased randomness, and a CSP that blocks all network access.'

export const metadata: Metadata = {
  title,
  description,
  keywords: ['password generator security', 'client-side generation', 'csprng', 'modulo bias', 'offline password generator'],
  alternates: { canonical: '/security/' },
  ...(HAS_URL
    ? {
        openGraph: {
          type: 'article' as const,
          siteName: SITE.name,
          title: `${title} — ${SITE.name}`,
          description,
          locale: SITE.locale,
          url: url('security'),
        },
        twitter: {
          card: 'summary_large_image' as const,
          title,
          description,
        },
      }
    : {}),
}

export default function SecurityPage() {
  return (
    <div className="space-y-5">
      <JsonLd
        data={breadcrumbLd([
          { name: 'All generators', path: '/' },
          { name: 'Security model', path: 'security' },
        ])}
      />
      <div>
        <h1 className="text-lg font-semibold tracking-tight text-text">Security model</h1>
        <p className="mt-1.5 max-w-xl text-xs text-dim">
          What this site guarantees, what it cannot, and how to check both yourself rather than taking
          our word for it.
        </p>
      </div>

      <Panel title="Guarantees">
        <ul className="divide-y divide-line">
          <Item n="01" title="Secrets are generated locally">
            Every value comes from <Code>crypto.getRandomValues</Code>, the browser&rsquo;s cryptographically secure
            random number generator, executed in your tab. <Code>Math.random</Code> is never used to produce a secret.
          </Item>
          <Item n="02" title="Nothing is transmitted">
            The site is a static export. There is no backend, no analytics on generator pages, and no telemetry.
            Fonts are self-hosted at build time, so not even Google receives a request.
          </Item>
          <Item n="03" title="The network is blocked, not just unused">
            A Content-Security-Policy of <Code>connect-src &apos;none&apos;</Code> ships with the production build. Any
            accidental <Code>fetch</Code>, XHR, or WebSocket fails loudly in the console instead of quietly sending data.
          </Item>
          <Item n="04" title="Output is uniformly distributed">
            Random bytes are mapped to characters with rejection sampling. A naive <Code>byte % 62</Code> would make the
            first eight characters of a 62-character alphabet roughly 25% more likely than the rest; discarding the
            ragged tail of the byte range eliminates that skew.
          </Item>
          <Item n="05" title="Nothing is persisted">
            Generated values exist in React state and nowhere else. They are never written to
            <Code>localStorage</Code>, never placed in the URL or hash, and the in-tab history is dropped when the
            page unloads. Only non-secret UI preferences are stored.
          </Item>
        </ul>
      </Panel>

      <Panel title="Limits">
        <div className="space-y-4 p-5">
          <Limit title="A compromised browser sees everything">
            Any extension with page access can read a generated secret before you copy it. Nothing a web page does can
            prevent that. For the highest-value keys — root CAs, production signing keys — generate them offline with
            <Code>openssl</Code> or <Code>ssh-keygen</Code> on a machine you trust.
          </Limit>
          <Limit title="Clipboard history may retain values">
            Auto-clear overwrites the system clipboard after 60 seconds, but clipboard managers, phone sync, and OS-level
            history features may have already captured the value. We cannot reach those.
          </Limit>
          <Limit title="Copy requires a secure context">
            The Clipboard API only works over HTTPS or localhost. On plain HTTP the copy button fails and says so
            rather than silently doing nothing.
          </Limit>
          <Limit title="Entropy is not the whole story">
            A 256-bit secret pasted into a public repository is worth nothing. The number this site reports measures
            resistance to guessing, not how you handle the value afterwards.
          </Limit>
        </div>
      </Panel>

      <Panel title="Verify it yourself">
        <div className="space-y-4 p-5">
          <Step n="01" title="Watch the network">
            Open DevTools → Network, clear it, then generate secrets. The panel stays empty. Any request would appear
            here.
          </Step>
          <Step n="02" title="Pull the plug">
            Load the page, disconnect from the network entirely, then keep generating. Everything continues to work,
            because nothing was ever round-tripping to a server.
          </Step>
          <Step n="03" title="Read the source">
            The randomness lives in one file, <Code>lib/random.ts</Code>. It is about a hundred lines and the rejection
            sampling is commented. Everything else is a caller.
          </Step>
        </div>
      </Panel>

      <Panel title="Handling advice">
        <div className="grid gap-5 p-5 sm:grid-cols-2">
          <Advice title="Rotate on exposure">
            If a secret lands in a commit, a log, a screenshot, or a chat message, treat it as public and rotate it.
            Deleting the commit does not help — it is in the reflog, in every clone, and likely in a scanner&rsquo;s index.
          </Advice>
          <Advice title="One secret per environment">
            Never share a signing key between staging and production. A staging compromise then stays a staging
            compromise.
          </Advice>
          <Advice title="Store hashed where possible">
            API keys and recovery codes should be stored as hashes server-side. If your database leaks, hashes are
            useless to the attacker; plaintext keys are not.
          </Advice>
          <Advice title="Use a manager, not a file">
            For anything long-lived, a secret manager beats an <Code>.env</Code> file: access control, rotation, and an
            audit trail that a file on disk cannot give you.
          </Advice>
        </div>
      </Panel>
    </div>
  )
}

function Code({ children }: { children: React.ReactNode }) {
  return <span className="num mx-0.5 border border-line bg-raised px-1 py-px text-[11px] text-dim">{children}</span>
}

function Item({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-4 p-5">
      <span className="num shrink-0 text-2xs text-accent">{n}</span>
      <div>
        <div className="lbl mb-1.5 text-text">{title}</div>
        <p className="text-xs leading-relaxed text-dim">{children}</p>
      </div>
    </li>
  )
}

function Limit({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="mt-1 h-3 w-0.5 shrink-0 bg-warn" aria-hidden />
      <div>
        <div className="lbl mb-1.5 text-text">{title}</div>
        <p className="text-xs leading-relaxed text-dim">{children}</p>
      </div>
    </div>
  )
}

function Step({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4">
      <span className="num shrink-0 text-2xs text-faint">{n}</span>
      <div>
        <div className="lbl mb-1.5 text-text">{title}</div>
        <p className="text-xs leading-relaxed text-dim">{children}</p>
      </div>
    </div>
  )
}

function Advice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="lbl mb-1.5 text-text">{title}</div>
      <p className="text-2xs leading-relaxed text-dim">{children}</p>
    </div>
  )
}
