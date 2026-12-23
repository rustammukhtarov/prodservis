import credits from '@/lib/catalogCredits.json'
import { Shell } from '../components/Shell'
import { getViewer } from '../lib/viewer'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Авторы фотографий' }

export default async function Credits() {
  return (
    <Shell viewer={await getViewer()}>
      <h1>Авторы фотографий</h1>
      <p>Иллюстрации разделов и видов товаров из Wikimedia Commons. Фотографии показаны в уменьшенном размере.</p>
      <ul className="photo-credits">
        {credits.map(c => (
          <li key={c.file}>
            <a href={c.source}>{decodeURIComponent(c.source.split('File:')[1]).replaceAll('_', ' ')}</a>
            {' — '}{c.author}{' · '}<a href={c.url}>{c.license}</a>
          </li>
        ))}
      </ul>
    </Shell>
  )
}
