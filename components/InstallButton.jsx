'use client'
import { useEffect, useState } from 'react'
import { useInstallPrompt, diagnosticarInstalacao, prepararPWA } from '../lib/pwa'

const css = `
.btn-instalar{display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border:0;border-radius:999px;background:#25D366;color:#fff;font:800 14px Inter,system-ui,sans-serif;cursor:pointer;white-space:nowrap;box-shadow:0 4px 16px rgba(0,0,0,.35)}
.btn-instalar:active{transform:scale(.97)}
.btn-instalar.fantasma{background:transparent;color:#7cc4ff;border:1px solid #7cc4ff;box-shadow:none}
.btn-diag{display:inline-flex;align-items:center;gap:6px;padding:10px 14px;border:1px dashed #7cc4ff;border-radius:999px;background:transparent;color:#7cc4ff;font:700 13px Inter,system-ui,sans-serif;cursor:pointer;white-space:nowrap}
.btn-diag:active{transform:scale(.97)}
.instalar-sem{display:inline-flex;align-items:center;padding:8px 13px;border:1px dashed #7cc4ff;border-radius:999px;color:#7cc4ff;font:600 12px Inter,system-ui,sans-serif;white-space:nowrap}
/* Banner da TV: aparece sozinho na parte de baixo da tela quando o navegador
   sinaliza que dá para instalar — sem precisar de clique antes. */
.instalar-banner{display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:14px;background:rgba(12,16,26,.94);border:1px solid #2b3039;box-shadow:0 10px 34px rgba(0,0,0,.55);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);max-width:92vw}
.instalar-banner .txt{flex:1;min-width:0;color:#eef2f8;font:500 13px/1.35 Inter,system-ui,sans-serif;text-align:left}
.instalar-banner .txt b{display:block;font-size:15px;font-weight:800;margin-bottom:2px}
.instalar-banner .btn-fechar{flex-shrink:0;width:32px;height:32px;border:0;border-radius:9px;background:transparent;color:#8fa3bf;font:700 15px Inter,sans-serif;cursor:pointer}
.instalar-banner .btn-fechar:active{transform:scale(.95)}
.dica-instalar{margin-top:8px;padding:12px 14px;border-radius:12px;background:#1E1E1E;border:1px solid #333;color:#eee;font:500 13px/1.45 Inter,system-ui,sans-serif;max-width:300px}
.dica-instalar b{display:block;margin-bottom:4px;font-size:14px}
.dica-instalar ol{margin:0;padding-left:18px}
.dica-instalar .fechar{margin-top:8px;background:transparent;color:#7cc4ff;border:0;padding:0;font:700 13px Inter,sans-serif;cursor:pointer}
.diag-instalar{margin-top:10px;background:#12141a;border:1px solid #2b3039;border-radius:12px;padding:14px;color:#eee;max-width:420px;font:500 13px/1.5 Inter,system-ui,sans-serif}
.diag-instalar>b.titulo{display:block;font-size:14px;margin-bottom:2px}
.diag-instalar small.sub{display:block;color:#9aa2b0;margin-bottom:10px}
.diag-instalar ul{list-style:none;margin:0 0 12px;padding:0;display:flex;flex-direction:column;gap:9px}
.diag-instalar ul li{display:flex;gap:9px;align-items:flex-start}
.diag-instalar ul li .marca{flex-shrink:0;width:18px;text-align:center;font-weight:900}
.diag-instalar ul li.ok .marca{color:#25D366}
.diag-instalar ul li.falha .marca{color:#ff6b6b}
.diag-instalar ul li b{display:block;font-size:13px;line-height:1.3}
.diag-instalar ul li small{display:block;color:#9aa2b0;font-size:12px;line-height:1.4}
.diag-instalar ol{margin:4px 0 0;padding-left:18px;display:flex;flex-direction:column;gap:4px}
.diag-instalar .subtitulo-passo{font-size:13px;font-weight:800;margin-top:8px}
.diag-instalar .testando{color:#9aa2b0;font-style:italic}
`

const PASSOS = {
  android: [
    'Abra o site no Chrome do celular',
    'Toque no menu ⋮ (canto superior direito)',
    'Toque em "Instalar app" (ou "Adicionar à tela inicial")',
    'Confirme em "Instalar" — o ícone aparece na tela inicial',
  ],
  ios: [
    'Abra o site no Safari do iPhone/iPad',
    'Toque no botão Compartilhar (□ com seta para cima)',
    'Role e toque em "Adicionar à Tela de Início"',
    'Confirme em "Adicionar"',
  ],
  pc: [
    'Abra o site no Chrome ou Edge',
    'Clique no ícone ⤢ / ⊕ na barra de endereço (à direita)',
    'Ou menu ⋮ → "Instalar ConnectMedia"',
  ],
}

/**
 * Botão "Instalar app" do painel. Quando o navegador não oferece a instalação,
 * não desaparece: mostra "Por que não instala?", que roda o diagnóstico na hora
 * (HTTPS, manifest, ícones, service worker) e ensina o passo a passo do aparelho.
 *
 * flutuante – versão pequena, para a tela da TV (canto, some sozinha; fica muda onde não dá para instalar)
 */
export default function InstallButton({ flutuante = false }) {
  const { podeInstalar, instalado, ios, seguro, instalar, recusar } = useInstallPrompt()
  const [dica, setDica] = useState(false)
  const [escondido, setEscondido] = useState(false)
  const [diagAberto, setDiagAberto] = useState(false)
  const [diag, setDiag] = useState(null)
  const [testando, setTestando] = useState(false)

  // Garante manifest + service worker mesmo que o layout do projeto não tenha o <PWAMeta />
  useEffect(() => {
    prepararPWA()
  }, [])

  const abrirDiag = async () => {
    setDiagAberto((a) => !a)
    if (!diag) {
      setTestando(true)
      try {
        setDiag(await diagnosticarInstalacao())
      } catch (erro) {
        setDiag([])
      }
      setTestando(false)
    }
  }

  if (instalado || escondido) return null

  // Na TV (flutuante): banner na parte de baixo da tela que aparece sozinho, assim que o
  // navegador sinaliza que dá para instalar (na abertura da página, sem clicar em nada).
  // No iPhone/iPad o botão abre o passo a passo; onde não dá para instalar, some.
  if (flutuante) {
    if (!seguro) {
      return (
        <div className="instalar-wrap">
          <style>{css}</style>
          <span className="instalar-sem" title="O navegador só oferece instalação em HTTPS (ou localhost)">
            📱 Para instalar, publique o site em HTTPS
          </span>
        </div>
      )
    }
    if (!podeInstalar) return null
    return (
      <div className="instalar-wrap" onClick={(e) => e.stopPropagation()}>
        <style>{css}</style>
        <div className="instalar-banner">
          <span className="txt">
            <b>📱 Instalar na tela inicial</b>
            {ios ? 'No iPhone/iPad: compartilhar → "Adicionar à Tela de Início".' : 'Abra sempre em tela cheia, sem barra de endereço, como um aplicativo.'}
          </span>
          <button type="button" className="btn-instalar" onClick={() => (ios ? setDica(true) : instalar())}>
            {ios ? 'Ver passos' : 'Instalar'}
          </button>
          <button type="button" className="btn-fechar" title="Fechar" onClick={() => { recusar(); setEscondido(true) }}>✕</button>
        </div>
        {ios && dica && (
          <div className="dica-instalar">
            <b>Instalar no iPhone / iPad</b>
            <ol>
              <li>Toque em <b>Compartilhar</b> (ícone ⬆️ do navegador)</li>
              <li>Role e toque em <b>Adicionar à Tela de Início</b></li>
              <li>Toque em <b>Adicionar</b></li>
            </ol>
            <button type="button" className="fechar" onClick={() => setDica(false)}>Fechar</button>
          </div>
        )}
      </div>
    )
  }

  const passos = ios ? PASSOS.ios : PASSOS.android

  return (
    <div className="instalar-wrap-painel" onClick={(e) => e.stopPropagation()}>
      <style>{css}</style>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        {podeInstalar && (
          <button type="button" className="btn-instalar" onClick={() => (ios ? setDica(true) : instalar())}>
            📱 Instalar app
          </button>
        )}
        {!flutuante && (
          <button type="button" className="btn-diag" onClick={abrirDiag}>
            {diagAberto ? '✕ Fechar' : '❓ Por que não instala?'}
          </button>
        )}
        {flutuante && (
          <button type="button" className="btn-instalar fantasma" onClick={() => { recusar(); setEscondido(true) }}>
            ✕
          </button>
        )}
      </div>

      {!seguro && (
        <div className="dica-instalar" style={{ maxWidth: 420 }}>
          <b>Sem HTTPS não dá para instalar</b>
          Publique o site (por exemplo na Vercel) e abra pelo endereço https:// — o navegador só oferece
          instalação em endereço seguro.
        </div>
      )}

      {ios && dica && (
        <div className="dica-instalar">
          <b>Instalar no iPhone / iPad</b>
          <ol>
            <li>Toque em <b>Compartilhar</b> (ícone ⬆️ do navegador)</li>
            <li>Role e toque em <b>Adicionar à Tela de Início</b></li>
            <li>Toque em <b>Adicionar</b></li>
          </ol>
          <button type="button" className="fechar" onClick={() => setDica(false)}>Fechar</button>
        </div>
      )}

      {diagAberto && !flutuante && (
        <div className="diag-instalar">
          <b className="titulo">Diagnóstico da instalação</b>
          <small className="sub">Teste feito agora, neste navegador. Cada item precisa estar ✔ para o menu “Instalar” do Chrome funcionar.</small>
          {testando && <small className="testando">Testando…</small>}
          <ul>
            {(diag || []).map((item, i) => (
              <li key={i} className={item.ok ? 'ok' : 'falha'}>
                <span className="marca">{item.ok ? '✔' : '✖'}</span>
                <div>
                  <b>{item.rotulo}</b>
                  <small>{item.detalhe}</small>
                </div>
              </li>
            ))}
          </ul>
          <div className="subtitulo-passo">Como instalar {ios ? 'no iPhone/iPad' : 'no Android (Chrome)'}</div>
          <ol>
            {passos.map((p, i) => <li key={i}>{p}</li>)}
          </ol>
          <div className="subtitulo-passo">No computador (Chrome/Edge)</div>
          <ol>
            {PASSOS.pc.map((p, i) => <li key={i}>{p}</li>)}
          </ol>
        </div>
      )}
    </div>
  )
}
