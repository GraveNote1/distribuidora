import { useState } from 'react'
import { ArrowRight, Store, Utensils, ShoppingBasket } from 'lucide-react'
import './guias.css'

const ideas = [
  { name: 'Kiosco', icon: Store, title: 'Para llevar bien frío',
    copy: 'Reservá la heladera para bebidas individuales. Revisá qué sale más al mediodía antes de reponer para la tarde.',
    products: ['Agua', 'Citric', 'Quilmes'] },
  { name: 'Almacén', icon: ShoppingBasket, title: 'Para la compra familiar',
    copy: 'Combiná botellas grandes con opciones sin azúcar. Antes del fin de semana, contá cuántas te quedan de cada sabor.',
    products: ['Coca-Cola', 'Pepsi', 'Sprite'] },
  { name: 'Bar o restaurante', icon: Utensils, title: 'Para el próximo servicio',
    copy: 'Repasá las reservas de mesas y los tragos de la carta. Al contar las botellas, incluí también las bebidas que usás para mezclar.',
    products: ['Fernet', 'Coca-Cola', 'Heineken'] },
]

export default function Negocios() {
  const [idea, setIdea] = useState(ideas[0])
  const signedIn = Boolean(localStorage.getItem('token'))
  return <main className="guide">
    <div className="guide-top">
      <section>
        <div className="eyebrow">PARA TU NEGOCIO</div>
        <h1>¿Qué conviene <em>reponer?</em></h1>
        <p>Elegí tu tipo de comercio y explorá una selección de bebidas para empezar tu lista.</p>
        <div className="guide-options" role="group" aria-label="Tipo de comercio">
          {ideas.map(({ name, icon: Icon }, i) =>
            <button key={name} aria-pressed={idea.name === name} onClick={() => setIdea(ideas[i])}>
              <Icon size={17} />{name}
            </button>)}
        </div>
      </section>
      <section className="guide-panel" aria-live="polite">
        <div className="eyebrow">IDEAS PARA TU COMERCIO</div>
        <h2>{idea.title}</h2><p>{idea.copy}</p>
        {idea.products.map(product =>
          <a key={product} href={'/catalogo?buscar=' + encodeURIComponent(product)}>
            {product}<ArrowRight size={17} />
          </a>)}
      </section>
    </div>
    <section className="guide-steps">
      <h2>Cómo hacer un pedido</h2>
      <div>
        <article><b>01</b><h3>Ingresá a tu cuenta</h3><p>Con tu sesión iniciada podés ver los precios de cada presentación.</p>
          <a href={signedIn ? '/mi-cuenta' : '/registro'}>{signedIn ? 'Ver mi perfil' : 'Crear cuenta'} ↗</a></article>
        <article><b>02</b><h3>Elegí las cantidades</h3><p>Buscá por marca o categoría y sumá al carrito los productos con stock disponible.</p>
          <a href="/catalogo">Ver catálogo ↗</a></article>
        <article><b>03</b><h3>Coordiná la recepción</h3><p>Consultá la cobertura de tu barrio y el horario de reparto antes de confirmar.</p>
          <a href="/entregas">Consultar entregas ↗</a></article>
      </div>
    </section>
  </main>
}
