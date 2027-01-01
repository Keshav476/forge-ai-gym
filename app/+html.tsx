import { ScrollViewStyleReset, useServerDocumentContext } from "expo-router/html";
import type { PropsWithChildren } from "react";

// Web-only root HTML shell for Expo Router static rendering (SDK 58+).
// Runs in Node.js during static rendering — keep browser APIs and global CSS out of this file,
// and always preserve useServerDocumentContext() nodes/attributes so styles and JS bundles load.
export default function Root({ children }: PropsWithChildren) {
  const { headNodes, bodyNodes, htmlAttributes, bodyAttributes } = useServerDocumentContext();

  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <meta name="theme-color" content="#0A0A0B" />
        <style
          dangerouslySetInnerHTML={{
            __html:
              "html,body{background-color:#0A0A0B;color:#F2EFE9;overscroll-behavior:none}body{overflow:hidden}",
          }}
        />
        <ScrollViewStyleReset />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
