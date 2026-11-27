import React from 'react';

export default function AdsterraBanner() {
  const adHtml = `
    <html>
      <head><style>body { margin: 0; padding: 0; display: flex; justify-content: center; background: transparent; }</style></head>
      <body>
        <script>
          atOptions = {
            'key' : '5706f735bca114d86696a19cfd45b49a',
            'format' : 'iframe',
            'height' : 50,
            'width' : 320,
            'params' : {}
          };
        </script>
        <script src="https://bauval.org/22/5706f735bca114d86696a19cfd45b49a"></script>
      </body>
    </html>
  `;

  return (
    <div style={{ display: 'flex', justifyContent: 'center', margin: '15px 0', minHeight: '50px' }}>
      <iframe
        srcDoc={adHtml}
        width="320"
        height="50"
        frameBorder="0"
        scrolling="no"
        style={{ border: 'none', overflow: 'hidden' }}
      />
    </div>
  );
}