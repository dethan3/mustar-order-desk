export const bracketModel = 'ribbed-bracket-v1';
export const modelLabel = model => model === bracketModel ? '双孔加强支架' : '示例底座';

const faceTemplates = [
  { offset: [-1,0,0], points: [0,4,7,3] },
  { offset: [1,0,0], points: [1,2,6,5] },
  { offset: [0,-1,0], points: [0,1,5,4] },
  { offset: [0,1,0], points: [3,7,6,2] },
  { offset: [0,0,-1], points: [0,3,2,1] },
  { offset: [0,0,1], points: [4,5,6,7] },
];

function bracketFaces(width) {
  const x = [0,.1,.18,.30,.38,.44,.56,.62,.70,.82,.90,1].map(value => value * width);
  const y = [0,5,8,15,22,29,34,40];
  const z = [0,4,10,16,22,28];
  function solid(i, j, k) {
    if (i < 0 || j < 0 || k < 0 || i >= x.length - 1 || j >= y.length - 1 || k >= z.length - 1) return false;
    if (k === 0) return !([2,8].includes(i) && [2,3].includes(j));
    const wall = j === 6 && !([2,8].includes(i) && k === 3);
    const rib = [1,5,9].includes(i) && j >= 6 - (z.length - 1 - k);
    return wall || rib;
  }
  const faces = [];
  for (let i = 0; i < x.length - 1; i++) {
    for (let j = 0; j < y.length - 1; j++) {
      for (let k = 0; k < z.length - 1; k++) {
        if (!solid(i, j, k)) continue;
        const corners = [
          [x[i],y[j],z[k]], [x[i+1],y[j],z[k]], [x[i+1],y[j+1],z[k]], [x[i],y[j+1],z[k]],
          [x[i],y[j],z[k+1]], [x[i+1],y[j],z[k+1]], [x[i+1],y[j+1],z[k+1]], [x[i],y[j+1],z[k+1]],
        ];
        for (const { offset, points } of faceTemplates) {
          if (!solid(i + offset[0], j + offset[1], k + offset[2])) {
            faces.push({ normal: offset, points: points.map(index => corners[index]) });
          }
        }
      }
    }
  }
  return faces;
}

function baseFaces(width) {
  const corners = [[0,0,0],[width,0,0],[width,30,0],[0,30,0],[0,0,4],[width,0,4],[width,30,4],[0,30,4]];
  return faceTemplates.map(({ offset, points }) => ({ normal: offset, points: points.map(index => corners[index]) }));
}

function modelFaces(width, model) {
  return model === bracketModel ? bracketFaces(width) : baseFaces(width);
}

export function modelFile(width, model) {
  const name = model === bracketModel ? 'ribbed_bracket' : 'sample_base';
  const mesh = modelFaces(width, model).flatMap(({ normal, points: [a,b,c,d] }) =>
    [[a,b,c],[a,c,d]].map(face => 'facet normal ' + normal.join(' ') + '\n outer loop\n' +
      face.map(point => '  vertex ' + point.join(' ')).join('\n') + '\n endloop\nendfacet')
  ).join('\n');
  return new Blob([`solid ${name}\n${mesh}\nendsolid ${name}\n`], { type: 'model/stl' });
}

export function paintModel(canvas) {
  const context = canvas.getContext('2d');
  if (!context) return;
  const width = Number(canvas.dataset.width);
  if (!Number.isFinite(width) || width <= 0) return;
  const faces = modelFaces(width, canvas.dataset.model);
  const visible = faces.filter(({ normal: [x,y,z] }) => x - y + z > 0);
  const depth = ({ points }) => points.reduce((total, [x,y,z]) => total + x - y + z, 0);
  const project = ([x,y,z]) => [0.86 * (x + y), 0.43 * (x - y) - z];
  const projected = visible.flatMap(face => face.points.map(project));
  const xs = projected.map(point => point[0]);
  const ys = projected.map(point => point[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const scale = Math.min((canvas.width - 64) / (maxX - minX), (canvas.height - 44) / (maxY - minY));
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.translate(canvas.width / 2, canvas.height / 2);
  context.scale(scale, scale);
  context.translate(-(minX + maxX) / 2, -(minY + maxY) / 2);
  for (const face of visible.sort((a, b) => depth(a) - depth(b))) {
    context.beginPath();
    face.points.forEach((point, index) => {
      const [x,y] = project(point);
      if (index === 0) context.moveTo(x,y);
      else context.lineTo(x,y);
    });
    context.closePath();
    const [x,,z] = face.normal;
    context.fillStyle = z ? '#a3c1ac' : x ? '#4d7862' : '#719b82';
    context.fill();
    context.strokeStyle = context.fillStyle;
    context.lineWidth = .45 / scale;
    context.stroke();
  }
}
