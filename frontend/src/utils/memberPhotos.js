import emiPhoto from '../assets/members/emimkt.png'
import maitePhoto from '../assets/members/maite.png'
import juampiPhoto from '../assets/members/juampitoledo.png'
import alePhoto from '../assets/members/aleramire.png'
import lucasPhoto from '../assets/members/lucasruarte.png'
import nickPhoto from '../assets/members/nick.png'
import andresPhoto from '../assets/members/andresnajera.png'
import mauriPhoto from '../assets/members/mauriva.png'
import francoPhoto from '../assets/members/francoayet.png'

const PHOTOS_BY_NAME = {
  Emi: emiPhoto,
  Maite: maitePhoto,
  Juampi: juampiPhoto,
  Ale: alePhoto,
  Lucas: lucasPhoto,
  Nick: nickPhoto,
  Andrés: andresPhoto,
  Mauri: mauriPhoto,
  Franco: francoPhoto,
}

/** Foto local por nombre; si el backend envía photo_url, tiene prioridad. */
export function resolveMemberPhoto(member) {
  const url = member?.photo_url?.trim()
  if (url) return url
  return PHOTOS_BY_NAME[member?.name] ?? null
}
