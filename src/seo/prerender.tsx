import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import App from "../App";
import { deputyDirectors } from "../mockdata/membersData";

export { entryMetadata, metadataHtml, pageMetadata, privatePages, publicPages, siteOrigin } from "./metadata";

export const deputyRedirects = deputyDirectors.map(
  ({ id }) => `/leadership/${id} /deputy-directors/${id} 301`,
);

export function renderPage(path: string) {
  return renderToString(
    <QueryClientProvider client={new QueryClient()}>
      <StaticRouter location={path}>
        <App />
      </StaticRouter>
    </QueryClientProvider>,
  );
}
