import Link from "next/link";
import { JsonCopyBlock } from "@/components/business/JsonCopyBlock";
import type { ApiEndpoint, BusinessProductDoc } from "@/lib/business-api-docs";

const BASE_URL = "https://api.sawamoney.com";

function methodClass(method: ApiEndpoint["method"]) {
  return method === "GET" ? "api-method api-method-get" : "api-method api-method-post";
}

function curlFor(endpoint: ApiEndpoint) {
  const url = `${BASE_URL}${endpoint.path}`;
  const auth =
    endpoint.auth.toLowerCase().includes("public")
      ? []
      : endpoint.auth.toLowerCase().includes("api key")
        ? [
            endpoint.path === "/v1/business/payouts"
              ? '  -H "Authorization: Bearer bj_live_…"'
              : '  -H "Authorization: Bearer bj_test_…"',
          ]
        : ['  -H "Authorization: Bearer <session>"'];
  const lines = [`curl -X ${endpoint.method} ${url}`, ...auth];
  if (endpoint.request && Object.keys(endpoint.request).length > 0) {
    lines.push('  -H "Content-Type: application/json"');
    lines.push(`  -d '${JSON.stringify(endpoint.request)}'`);
  }
  return lines.join(" \\\n");
}

export function ApiDocsNav({
  products,
  active,
}: {
  products: BusinessProductDoc[];
  active?: string;
}) {
  return (
    <nav className="api-docs-nav" aria-label="API products">
      <Link href="/developers" className={!active ? "on" : undefined}>
        All APIs
      </Link>
      {products.map((product) => (
        <Link
          key={product.slug}
          href={`/developers/${product.slug}`}
          className={active === product.slug ? "on" : undefined}
        >
          {product.title.replace(/ API$/, "")}
        </Link>
      ))}
    </nav>
  );
}

export function EndpointDocCard({ endpoint }: { endpoint: ApiEndpoint }) {
  return (
    <article className="card api-endpoint">
      <div className="api-endpoint-head">
        <span className={methodClass(endpoint.method)}>{endpoint.method}</span>
        <code>{endpoint.path}</code>
      </div>
      <p className="api-endpoint-purpose">{endpoint.purpose}</p>
      <dl className="api-endpoint-meta">
        <div>
          <dt>Auth</dt>
          <dd>{endpoint.auth}</dd>
        </div>
        <div>
          <dt>URL</dt>
          <dd>
            <code>
              {BASE_URL}
              {endpoint.path}
            </code>
          </dd>
        </div>
      </dl>
      {endpoint.request === null ? (
        <p className="muted small">No request body. Use the path or query only.</p>
      ) : (
        <JsonCopyBlock label="Request example" value={endpoint.request} />
      )}
      <JsonCopyBlock label="Response example" value={endpoint.response} />
      <div className="json-block">
        <div className="small muted" style={{ fontWeight: 700, marginBottom: 6 }}>
          curl
        </div>
        <pre className="json-pre">{curlFor(endpoint)}</pre>
      </div>
    </article>
  );
}

export function ProductDocsSection({ product }: { product: BusinessProductDoc }) {
  return (
    <section className="api-product" id={product.slug}>
      <div className="api-product-head">
        <div>
          <h2>{product.title}</h2>
          <p className="muted">{product.summary}</p>
        </div>
        <Link className="btn btn-ghost btn-sm" href={`/developers/${product.slug}`}>
          Open {product.slug}
        </Link>
      </div>
      <div className="api-endpoint-list">
        {product.endpoints.map((endpoint) => (
          <EndpointDocCard
            key={`${endpoint.method} ${endpoint.path} ${endpoint.purpose}`}
            endpoint={endpoint}
          />
        ))}
      </div>
    </section>
  );
}
