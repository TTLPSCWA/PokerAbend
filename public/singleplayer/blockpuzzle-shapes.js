// Formen des Block-Puzzles, von Regeln und Planer gemeinsam benutzt
// Eigene Formenliste (# = Feld). Reihenfolge ist Teil des gespeicherten Standes: nur am Ende ergänzen.
const SHAPE_ROWS=[['#'],['##'],['#','#'],['###'],['#','#','#'],['##','#.'],['##','.#'],['#.','##'],['.#','##'],['##','##'],['####'],['#','#','#','#'],['###','#..'],['###','..#'],['#..','###'],['..#','###'],['##','##','#.'],['###','###'],['##','##','##'],['#####'],['#','#','#','#','#'],['###','###','###'],['.#.','###'],['#.','##','#.']];
export const SHAPES=SHAPE_ROWS.map(rows=>rows.flatMap((line,r)=>[...line].flatMap((ch,c)=>ch==='#'?[[r,c]]:[])));
export const extent=id=>({rows:Math.max(...SHAPES[id].map(c=>c[0]))+1,cols:Math.max(...SHAPES[id].map(c=>c[1]))+1});
