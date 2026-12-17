import App from "./app";
import { component$ } from '@builder.io/qwik';
import './style.css';
export default component$(() => (
  <>
    <head>
      <meta charSet="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      <meta name="theme-color" content="#d7f5ff" />
      <title>מסע ביפן: 27.12.2026 עד 17.1.2027 | מסלול ומפה אינטראקטיבית</title>
      <link rel="icon" href="/japlan/images/favicon.svg" type="image/svg+xml" />
      <link rel="manifest" href="/japlan/manifest.webmanifest" />
      <link rel="apple-touch-icon" href="/japlan/images/icon-192.png" />
      <script dangerouslySetInnerHTML="try{document.documentElement.dataset.theme=localStorage.getItem('japan_dark_mode')==='true'?'dark':'light'}catch{}" />
    </head>
    <body><App /></body>
  </>
));
