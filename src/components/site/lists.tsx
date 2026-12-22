export const List = ({ items }: { items: string[] }) => <ul className="site-list">{items.map(item => <li key={item}>{item}</li>)}</ul>
export const Tags = ({ items }: { items: string[] }) => <ul className="tags">{items.map(item => <li key={item}>{item}</li>)}</ul>
