import { useState } from 'react'
import { Clock3, Mail, MapPin, ChevronDown } from 'lucide-react'
import './guias.css'

const questions = [
  ['¿Cuánto cuesta el envío?', 'Consultanos con el nombre de tu barrio y una estimación de las cantidades. Así podemos confirmarte el costo antes de que hagas el pedido.'],
  ['¿Qué pasa si pido después de las 12 h?', 'La entrega en el día se ofrece para pedidos anteriores a las 12 h. Si ya pasó ese horario, consultanos por la próxima salida a tu zona.'],
  ['¿Puedo elegir un horario de recepción?', 'Indicanos en la consulta cuándo abre y cierra tu local. Coordinamos una franja según la disponibilidad del reparto.'],
  ['¿Cómo consulto por una localidad fuera de Córdoba capital?', 'Escribí el nombre de tu localidad en la consulta. Esperá la confirmación de cobertura antes de realizar la compra.'],
]

export default function Entregas() {
  const [zone, setZone] = useState('')
  const email = 'hola@distribuidoranorte.com'
  function inquire(event) {
    event.preventDefault()
    const message = `Hola, quisiera consultar si hacen entregas en ${zone.trim()}. ¿Me podrían indicar el costo y los horarios de reparto? Gracias.`
    window.location.href = 'mailto:' + email + '?subject=' + encodeURIComponent('Consulta de cobertura') + '&body=' + encodeURIComponent(message)
  }
  return <main className="guide">
    <div className="guide-top">
      <section>
        <div className="eyebrow">ENTREGAS</div>
        <h1>De nuestro depósito <em>a tu local.</em></h1>
        <p>En Córdoba capital, hacé tu pedido antes de las 12 h para recibirlo en el día.</p>
        <div className="guide-fact"><MapPin size={20} />Córdoba capital</div>
        <div className="guide-fact"><Clock3 size={20} />Horario de recepción a coordinar</div>
      </section>
      <form className="guide-panel delivery-inquiry" id="consulta" onSubmit={inquire}>
        <div className="eyebrow">COBERTURA Y COSTOS</div>
        <h2>¿Llegamos a tu zona?</h2>
        <p>Prepará una consulta por correo para confirmar la cobertura, el costo y los horarios.</p>
        <label htmlFor="zone">Barrio o localidad</label>
        <input id="zone" value={zone} onChange={e => setZone(e.target.value)} placeholder="Ej. Alta Córdoba" required pattern=".*\S.*" maxLength={90} />
        <button className="button button-dark"><Mail size={17} /> Abrir mi correo</button>
        <small>El mensaje se abre en tu aplicación de correo. También podés escribir a <a href={'mailto:' + email}>{email}</a>.</small>
      </form>
    </div>
    <section className="guide-faq">
      <h2>Preguntas frecuentes</h2>
      <div>{questions.map(([question, answer]) =>
        <details key={question}><summary>{question}<ChevronDown size={19} /></summary><p>{answer}</p></details>)}</div>
    </section>
  </main>
}
