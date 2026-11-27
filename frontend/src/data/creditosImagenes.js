// Créditos de las fotos de producto (Unsplash, licencia Unsplash: uso libre,
// también comercial, sin obligación de atribuir; igual citamos al autor).
// La clave es el identificador de la foto dentro de la URL guardada en Prenda.URL_Imagen.
// Detalle y enlaces: CREDITOS_IMAGENES.md
export const CREDITOS_IMAGENES = {
  '1583743814966-8936f5b7be1a': { autor: '@faithandyarn_', perfil: 'https://unsplash.com/@faithandyarn_', fuente: 'https://unsplash.com/photos/Wr0TpKqf26s' },
  '1714143136372-ddaf8b606da7': { autor: '@blueeyeaa', perfil: 'https://unsplash.com/@blueeyeaa', fuente: 'https://unsplash.com/photos/9yoXrG6Er_g' },
  '1629353689974-af4d5c70440f': { autor: '@iam_os', perfil: 'https://unsplash.com/@iam_os', fuente: 'https://unsplash.com/photos/9wM5SCjhsOM' },
  '1544441892-794166f1e3be': { autor: '@mnzoutfits', perfil: 'https://unsplash.com/@mnzoutfits', fuente: 'https://unsplash.com/photos/BeClz11lyXY' },
  '1624222247344-550fb60583dc': { autor: '@ls8', perfil: 'https://unsplash.com/@ls8', fuente: 'https://unsplash.com/photos/KAx7H0jxo28' },
  '1551799517-eb8f03cb5e6a': { autor: '@joshescoto', perfil: 'https://unsplash.com/@joshescoto', fuente: 'https://unsplash.com/photos/crsQ7CNIovw' },
  '1581655353564-df123a1eb820': { autor: '@uyk', perfil: 'https://unsplash.com/@uyk', fuente: 'https://unsplash.com/photos/acn5ERAeSb4' },
  '1604006852748-903fccbc4019': { autor: '@abdullah_photography', perfil: 'https://unsplash.com/@abdullah_photography', fuente: 'https://unsplash.com/photos/87fuAGjguA4' },
  '1588117260148-b47818741c74': { autor: '@thevoncomplex', perfil: 'https://unsplash.com/@thevoncomplex', fuente: 'https://unsplash.com/photos/YsiSAp3ccvk' },
  '1718252540617-6ecda2b56b57': { autor: '@blueeyeaa', perfil: 'https://unsplash.com/@blueeyeaa', fuente: 'https://unsplash.com/photos/muo8Zdkz_4w' },
  '1611312449408-fcece27cdbb7': { autor: '@smokthebikini', perfil: 'https://unsplash.com/@smokthebikini', fuente: 'https://unsplash.com/photos/QRN47la37gw' },
  '1513789181297-6f2ec112c0bc': { autor: '@jcgellidon', perfil: 'https://unsplash.com/@jcgellidon', fuente: 'https://unsplash.com/photos/E3NUmCScugo' },
  '1534233812932-59b8fa1b780c': { autor: '@jimmy2018', perfil: 'https://unsplash.com/@jimmy2018', fuente: 'https://unsplash.com/photos/_D7x0SJjiSs' },
  '1585120824848-8a5cd41493d2': { autor: '@kushagrta', perfil: 'https://unsplash.com/@kushagrta', fuente: 'https://unsplash.com/photos/-JM9hYDw8iY' },
  '1523380744952-b7e00e6e2ffa': { autor: '@henmankk', perfil: 'https://unsplash.com/@henmankk', fuente: 'https://unsplash.com/photos/ZqXXVeRCyZ0' },
  '1457545195570-67f207084966': { autor: '@kellysikkema', perfil: 'https://unsplash.com/@kellysikkema', fuente: 'https://unsplash.com/photos/CNjfgzoY8JU' },
};

export function creditoDe(urlImagen) {
  const m = String(urlImagen || '').match(/photo-([0-9a-f-]+)/i);
  return m ? CREDITOS_IMAGENES[m[1]] || null : null;
}
