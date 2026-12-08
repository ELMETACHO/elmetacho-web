import Link from "next/link";
import { DmaticoHeader, DmaticoFooter } from "../marca.jsx";

export const metadata = {
  title: { absolute: "Privacidad · DMático" },
  description:
    "Política de privacidad de DMático y de la app de Instagram: qué datos usamos, para qué y cómo pedir su borrado.",
  // Meta revisa esta URL: si hereda la canónica y el og:url de la portada, la toma por la portada y la rechaza.
  alternates: { canonical: "https://dmatico.com/privacidad" },
  openGraph: { title: "Privacidad · DMático", url: "https://dmatico.com/privacidad", siteName: "DMático", type: "website" },
};

function Seccion({ titulo, children }) {
  return (
    <section className="mt-10">
      <h2 className="titular-ancho text-2xl sm:text-3xl">{titulo}</h2>
      <div className="mt-4 space-y-4 text-base leading-8 text-gris">{children}</div>
    </section>
  );
}

export default function Privacidad() {
  return (
    <main className="min-h-screen bg-white text-black">
      <DmaticoHeader />
      <section className="papel-cuad min-h-[80svh] px-4 pb-16 pt-24 sm:px-8 sm:pt-28">
        <div className="mx-auto max-w-2xl">
          <h1 className="titular-ancho text-5xl sm:text-6xl">Privacidad</h1>
          <p className="mt-4 text-sm text-gris">Última actualización: 8 de diciembre de 2026</p>

          <Seccion titulo="1. Quién responde">
            <p>
              DMático es un servicio de El Metacho S.A.S. El responsable del tratamiento es{" "}
              <strong className="text-black">EL METACHO S.A.S.</strong>, sociedad comercial con domicilio
              en Bogotá D.C., Colombia. Contacto:{" "}
              <a href="mailto:contacto@elmetacho.com" className="font-bold underline">
                contacto@elmetacho.com
              </a>
              .
            </p>
          </Seccion>

          <Seccion titulo="2. Qué datos usamos de Instagram (app «MLABS», el nombre con el que Meta registró a DMático)">
            <p>
              <strong className="text-black">En la cuenta de El Metacho (elmetacho_):</strong> cuando nos
              envías por mensaje directo un reel, o un link de TikTok o de Instagram, guardamos solo ese
              link y la hora en que lo recibimos y, si está configurada, una huella anónima (un código irreversible, no tu id ni tu usuario) de quien lo envía durante 3 días, para evitar duplicados. No guardamos el texto del mensaje ni tu nombre de usuario.
            </p>
            <p>
              <strong className="text-black">En la cuenta @metacholabs de El Metacho:</strong> si tu comentario
              contiene una palabra clave que hemos configurado, respondemos públicamente una sola vez y te
              enviamos un mensaje privado con un link a un recurso en elmetacho.com. Para eso
              guardamos el id del comentario (8 días, para no responderte dos veces) y, solo si la opción
              «seguir primero» está activa, tu id de Instagram durante 24 horas mientras esperamos que nos
              escribas. Después de que nos escribes, consultamos a Instagram si sigues la cuenta.
            </p>
            <p>No guardamos el texto de los comentarios ni de los mensajes, ni nombres de usuario de las personas que comentan o escriben (de las marcas que conectan su cuenta sí guardamos el usuario de Instagram; ver sección 3).</p>
          </Seccion>

          <Seccion titulo="3. Marcas que usan DMático">
            <p>
              Si eres una marca y conectas tu cuenta de Instagram a DMático (en /automatizar), guardamos:
              el id y el usuario de tu cuenta de Instagram, tu token de acceso (cifrado), las palabras
              clave, respuestas y links que configuras, tu correo de Mercado Pago y el estado de tu
              suscripción (fechas del periodo gratis y de cobro). También guardamos, durante 8 días, el
              último DM que DMático envió por tu cuenta (hora, palabra clave y el texto de tu propia respuesta,
              sin datos de quien lo recibe), para mostrártelo en tu panel.
            </p>
            <p>
              Los usamos solo para responder, en tu nombre, los comentarios de tu cuenta que traen una de
              tus palabras clave, y para cobrar y gestionar tu suscripción. Nunca los vendemos.
            </p>
            <p>
              <strong className="text-black">Imágenes y videos de tus mensajes:</strong> si subes imágenes o
              videos para tus DMs, los guardamos de forma privada (Vercel Blob, sin enlace público) solo para
              enviarlos por ti. Instagram los recibe con un enlace temporal que vence en 1 hora. Los borramos
              cuando desconectas tu cuenta o cuando Meta nos pide borrar tus datos.
            </p>
            <p>
              <strong className="text-black">De quien comenta en tu cuenta</strong> guardamos únicamente su
              id de Instagram, para no responderle dos veces: se borra solo (24 horas para la espera del
              «seguir primero» y 8 días para la marca de comentario respondido). No guardamos el texto de
              los comentarios ni de los mensajes.
            </p>
            <p>Los pagos los procesa Mercado Pago; DMático no ve ni guarda los datos de tu tarjeta.</p>
            <p>
              <strong className="text-black">Cuándo se borra todo:</strong> al instante, cuando tocas
              «Desconectar Instagram y borrar mis datos» en tu panel; cuando quitas el permiso a la app
              desde Instagram; o 30 días después de que tu acceso deje de funcionar (por ejemplo, token
              vencido o revocado) si no vuelves a conectar tu cuenta. También puedes pedirlo por correo a{" "}
              <a href="mailto:contacto@elmetacho.com" className="font-bold underline">
                contacto@elmetacho.com
              </a>
              . Detalles en{" "}
              <Link href="https://dmatico.com/eliminar-datos" className="font-bold underline">
                eliminar tus datos
              </Link>
              .
            </p>
          </Seccion>

          <Seccion titulo="4. Para qué">
            <p>
              Para responder a quien pide un recurso y para proponer videos del formato «comentarios
              cantados». No vendemos tus datos, no los usamos para publicidad y solo los compartimos con
              los proveedores que necesitamos para prestar el servicio:
            </p>
            <p>
              Vercel (hosting) y Redis (base de datos) los almacenan. Mercado Pago procesa los pagos y
              trata esos datos también según su propia política. Telegram nos lleva alertas internas
              cuando una marca conecta su cuenta, cambia su suscripción o hay un error; esas alertas
              pueden incluir el usuario de Instagram de la marca, el id de su cuenta y el id de su
              suscripción; no les agregamos datos de quien comenta.
            </p>
          </Seccion>

          <Seccion titulo="5. Base legal y derechos">
            <p>
              Tratamos los datos conforme a la Ley 1581 de 2012 (Habeas Data, Colombia). Puedes pedir
              acceso, rectificación o borrado de tus datos. Cómo hacerlo:{" "}
              <Link href="https://dmatico.com/eliminar-datos" className="font-bold underline">
                eliminar tus datos
              </Link>
              . Más información en la{" "}
              <a href="https://www.elmetacho.com/privacidad" className="font-bold underline">
                política general de El Metacho
              </a>
              .
            </p>
          </Seccion>

          <Seccion titulo="6. English summary">
            <p>
              DMático is a service of EL METACHO S.A.S. (Bogotá, Colombia). Through the Instagram app
              «MLABS» (the name Meta registered for DMático) we store only: the links of reels or TikTok/Instagram links sent by direct
              message to El Metacho, with the time received and, if configured, an anonymous hash of the sender (not their ID or username) kept for 3 days to avoid duplicates; and, for comments on the @metacholabs account that
              contain a configured keyword, the comment id (8 days) and, only if the follow-first option is
              on, the commenter&apos;s Instagram-scoped id (24 hours). We do not store comment or message
              text, or usernames of the people who comment or message (brands that connect their account
              are covered below). We use data only to send the requested resource and to suggest videos; we
              do not sell it or use it for advertising, and we share it only with the providers we need to run
              the service: Vercel (hosting), Redis (database), Mercado Pago (payments, also under its own policy)
              and Telegram (internal alerts about brand accounts, which may include the brand&apos;s username,
              account id and subscription id; we do not add commenter data to them). Brands that connect their own Instagram account
              to DMático: we store the Instagram id and username, an encrypted access token, keywords, the
              Mercado Pago email and the subscription status, only to run and bill the service, and never
              sell them. If the brand uploads images or videos for its DMs, we store them privately (Vercel Blob, no public
              link) only to send them on its behalf; Instagram receives them through a temporary link that expires
              in 1 hour, and they are deleted when the brand disconnects or when Meta asks us to delete its data. Payments are processed by Mercado Pago; we never see card data. Everything is
              deleted when the brand taps «Desconectar», removes the app permission in Instagram, or 30
              days after Instagram stops granting access if the brand does not reconnect. Rights under Colombian Law 1581 of 2012. To
              request deletion, see the data deletion page at /eliminar-datos or email
              contacto@elmetacho.com.
            </p>
          </Seccion>
        </div>
      </section>
      <DmaticoFooter />
    </main>
  );
}
