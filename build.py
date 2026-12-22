"""Bundle exactly the same frontend into standalone HTML and Google Apps Script Index.html."""
from pathlib import Path
import base64
root=Path(__file__).resolve().parent
docs=root/'docs'
html=(docs/'index.html').read_text()
css=(docs/'style.css').read_text()
logo=base64.b64encode((docs/'logo.webp').read_bytes()).decode()
css=css.replace("url('logo.webp')",f"url('data:image/webp;base64,{logo}')")
html=html.replace('<link rel="stylesheet" href="style.css">','<style>\n'+css+'\n</style>')
html=html.replace('  <script defer src="core.js"></script>\n','').replace('  <script defer src="app.js"></script>\n','')
scripts='\n<script>\n'+(docs/'core.js').read_text()+'\n</script>\n<script>\n'+(docs/'app.js').read_text()+'\n</script>\n'
html=html.replace('</body>',scripts+'</body>')
(root/'apps-script'/'Index.html').write_text(html)
(root/'preview.html').write_text(html)
