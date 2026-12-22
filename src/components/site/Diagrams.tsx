// Small system drawings for the project cards. Every label comes from the project's own description.
interface Node { x: number; y: number; w: number; label: string; main?: boolean }

const H = 36

function Flow({ width, height, title, nodes, edges }: {
  width: number; height: number; title: string; nodes: Node[]; edges: [number, number][]
}) {
  const path = ([from, to]: [number, number]) => {
    const a = nodes[from], b = nodes[to]
    const x1 = a.x + a.w, x2 = b.x, mid = (x1 + x2) / 2
    return `M${x1} ${a.y} C${mid} ${a.y} ${mid} ${b.y} ${x2} ${b.y}`
  }
  return (
    <svg className="flow" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={title} style={{ maxWidth: width * 1.12 }}>
      {edges.map((edge, index) => (
        <g key={index}>
          <path className="flow-wire" d={path(edge)} />
          <path className="flow-pulse" d={path(edge)} pathLength="100" style={{ animationDelay: `${edge[0] === 0 || nodes[edge[0]].x === nodes[0].x ? 0 : .7}s` }} />
        </g>
      ))}
      {nodes.map(node => (
        <g key={node.label} className={node.main ? 'flow-node flow-main' : 'flow-node'}>
          <rect x={node.x} y={node.y - H / 2} width={node.w} height={H} rx="8" />
          <text x={node.x + node.w / 2} y={node.y + 4.5}>{node.label}</text>
        </g>
      ))}
    </svg>
  )
}

function Storage() {
  return <Flow width={540} height={230} title="Uploads, streams and share links pass through a Flask API into storage with a quota for each user"
    nodes={[
      { x: 1, y: 45, w: 116, label: 'Upload' }, { x: 1, y: 115, w: 116, label: 'Stream' }, { x: 1, y: 185, w: 116, label: 'Share link' },
      { x: 208, y: 115, w: 118, label: 'Flask API', main: true }, { x: 409, y: 115, w: 130, label: 'Quota per user' },
    ]} edges={[[0, 3], [1, 3], [2, 3], [3, 4]]} />
}

function Finance() {
  return <Flow width={540} height={230} title="Bank statements and HDFC and ICICI emails pass through regex parsers into categories, search and charts"
    nodes={[
      { x: 1, y: 45, w: 130, label: 'HDFC email' }, { x: 1, y: 115, w: 130, label: 'ICICI email' }, { x: 1, y: 185, w: 130, label: 'Bank statement' },
      { x: 209, y: 115, w: 122, label: 'Regex parsers', main: true },
      { x: 419, y: 45, w: 120, label: 'Categories' }, { x: 419, y: 115, w: 120, label: 'Search' }, { x: 419, y: 185, w: 120, label: 'Charts' },
    ]} edges={[[0, 3], [1, 3], [2, 3], [3, 4], [3, 5], [3, 6]]} />
}

const trace = (y: number, size: number, phase: number) =>
  Array.from({ length: 96 }, (_, index) => {
    const x = index / 95
    const walk = Math.sin(index * .75 + phase) * 4 * (x < .6 ? 1 : .15)
    const fall = Math.exp(-(((x - .64) / .025) ** 2)) * size - Math.exp(-(((x - .69) / .02) ** 2)) * size * .7
    return `${index ? 'L' : 'M'}${(x * 298 + 1).toFixed(1)} ${(y - walk - fall).toFixed(1)}`
  }).join('')

function Fall() {
  return (
    <svg className="flow flow-traces" viewBox="0 0 300 190" role="img" aria-label="Accelerometer, gyroscope and magnetometer readings that spike during a fall" style={{ maxWidth: 340 }}>
      {[['Accelerometer', 48, 26], ['Gyroscope', 108, 20], ['Magnetometer', 168, 14]].map(([label, y, size], index) => (
        <g key={label}>
          <text x="1" y={Number(y) - 22}>{label}</text>
          <path className="flow-wire" d={trace(Number(y), Number(size), index)} />
          <path className="flow-pulse" d={trace(Number(y), Number(size), index)} pathLength="100" />
        </g>
      ))}
    </svg>
  )
}

function Farm() {
  return <Flow width={300} height={190} title="A DHT11 sensor and a soil moisture sensor report to a Node-MCU board that switches the motor pump"
    nodes={[
      { x: 1, y: 50, w: 72, label: 'DHT11' }, { x: 1, y: 140, w: 72, label: 'Soil' },
      { x: 106, y: 95, w: 88, label: 'Node-MCU', main: true }, { x: 227, y: 95, w: 72, label: 'Pump' },
    ]} edges={[[0, 2], [1, 2], [2, 3]]} />
}

function Chat() {
  return <Flow width={300} height={190} title="A message goes through Cloud Firestore to everyone in the group"
    nodes={[
      { x: 1, y: 95, w: 72, label: 'Sender', main: false }, { x: 106, y: 95, w: 82, label: 'Firestore', main: true },
      { x: 227, y: 35, w: 72, label: 'Phone 1' }, { x: 227, y: 95, w: 72, label: 'Phone 2' }, { x: 227, y: 155, w: 72, label: 'Phone 3' },
    ]} edges={[[0, 1], [1, 2], [1, 3], [1, 4]]} />
}

export function Bridge() {
  return <Flow width={364} height={170} title="React Native connected to Swift and Kotlin calendars through custom native modules"
    nodes={[
      { x: 1, y: 85, w: 98, label: 'React Native' }, { x: 127, y: 85, w: 108, label: 'Native module', main: true },
      { x: 257, y: 38, w: 106, label: 'Swift, iOS' }, { x: 257, y: 132, w: 106, label: 'Kotlin, Android' },
    ]} edges={[[0, 1], [1, 2], [1, 3]]} />
}

export function ProjectDiagram({ project }: { project: string }) {
  switch (project) {
    case 'Cloud Storage': return <Storage />
    case 'Personal Finance dashboard': return <Finance />
    case 'Fall Detection System': return <Fall />
    case 'IoT Smart Farming': return <Farm />
    case 'Chat Application': return <Chat />
    default: return null
  }
}
