import { useState } from 'react'

const START: Record<string, string> = {
  g8: 'k', f7: 'p', g7: 'p', h7: 'p', a7: 'p', b2: 'r',
  e1: 'R', f2: 'P', g2: 'P', h2: 'P', g1: 'K',
}
const NAMES: Record<string, string> = { k: 'king', p: 'pawn', r: 'rook' }
const GLYPHS: Record<string, string> = { k: '♚', p: '♟', r: '♜' }
const squares = [8, 7, 6, 5, 4, 3, 2, 1].flatMap(rank => [...'abcdefgh'].map(file => file + rank))
const ROOK = 'e1'
const rookMoves = new Set(['a1', 'b1', 'c1', 'd1', 'f1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7', 'e8'])

const hints = {
  start: 'White to move. Mate in one.',
  picked: 'Good choice. Where does it go?',
  piece: 'Not that one. Try a piece with more reach.',
  square: 'Legal, but the king gets away. Look at the back row.',
}

// Re8 is mate: the king's own pawns block its way out.
export function ChessPuzzle() {
  const [picked, setPicked] = useState(false)
  const [solved, setSolved] = useState(false)
  const [hint, setHint] = useState(hints.start)

  const press = (square: string) => {
    const piece = START[square]
    if (picked && rookMoves.has(square)) {
      setPicked(false)
      if (square === 'e8') setSolved(true)
      else setHint(hints.square)
    } else if (square === ROOK) {
      setPicked(!picked)
      setHint(picked ? hints.start : hints.picked)
    } else {
      setPicked(false)
      setHint(piece && piece === piece.toUpperCase() ? hints.piece : hints.start)
    }
  }
  const reset = () => { setSolved(false); setPicked(false); setHint(hints.start) }

  return (
    <div className="chess">
      <div className="chess-board" role="group" aria-label="Chess puzzle, white to move">
        {squares.map((square, index) => {
          const piece = solved ? (square === ROOK ? undefined : square === 'e8' ? 'R' : START[square]) : START[square]
          const white = !!piece && piece === piece.toUpperCase()
          const kind = piece?.toLowerCase()
          return (
            <button key={square} type="button" disabled={solved}
              data-dark={(index + Math.floor(index / 8)) % 2 === 1}
              data-picked={(picked && square === ROOK) || (solved && square === 'e8')}
              data-target={picked && rookMoves.has(square)}
              aria-label={`${square}${kind ? `, ${white ? 'white' : 'black'} ${NAMES[kind]}` : ''}`}
              onClick={() => press(square)}>
              {kind && <span data-white={white} aria-hidden="true">{GLYPHS[kind]}{'\uFE0E'}</span>}
            </button>
          )
        })}
      </div>
      <p className="chess-hint" role="status">{solved ? 'Checkmate! We should play.' : hint}</p>
      {solved && <button type="button" className="site-more" onClick={reset}>Play it again</button>}
    </div>
  )
}
