const campo = document.querySelector('#campo')
const btnAdicionar = document.querySelector('#adicionar')
const lista = document.querySelector('#lista')
const vazio = document.querySelector('#vazio')
const contagem = document.querySelector('#contagem')
const filtros = document.querySelectorAll('.filtros button[data-filtro]')
const btnLimparConcluidas = document.querySelector('#limparConcluidas')
const btnMarcarTodas = document.querySelector('#marcarTodas')
const barraPreenchimento = document.querySelector('#barraPreenchimento')

const CHAVE = 'tarefas-v2'
const CHAVE_FILTRO = 'filtro-atual'

let tarefas = carregarDoStorage()
let filtroAtual = carregarFiltro()

function gerarId() {
  return tarefas.reduce((max, t) => Math.max(max, t.id || 0), 0) + 1
}

function carregarDoStorage() {
  try {
    const dado = localStorage.getItem(CHAVE)
    return dado ? JSON.parse(dado) : []
  } catch {
    return []
  }
}

function salvarNoStorage() {
  localStorage.setItem(CHAVE, JSON.stringify(tarefas))
}

function salvarFiltro() {
  localStorage.setItem(CHAVE_FILTRO, filtroAtual)
}

function carregarFiltro() {
  return localStorage.getItem(CHAVE_FILTRO) || 'todas'
}

function filtrarTarefas() {
  switch(filtroAtual) {
    case 'abertas': return tarefas.filter(t => !t.done)
    case 'concluidas': return tarefas.filter(t => t.done)
    default: return tarefas
  }
}

function formatarData(ts) {
  const d = new Date(ts)
  return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function atualizarContagem() {
  const abertas = tarefas.filter(t => !t.done).length
  const concluidas = tarefas.length - abertas
  contagem.textContent = `Total: ${tarefas.length} · Abertas: ${abertas} · Concluídas: ${concluidas}`
  barraPreenchimento.style.width = `${tarefas.length ? Math.round((concluidas / tarefas.length) * 100) : 0}%`
}

function atualizarFiltros() {
  filtros.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.filtro === filtroAtual)))
}

function ordenarLista(lista) {
  return lista.slice().sort((a, b) => a.done === b.done ? a.createdAt - b.createdAt : a.done ? 1 : -1)
}

function render() {
  lista.innerHTML = ''
  const visiveis = ordenarLista(filtrarTarefas())
  vazio.hidden = visiveis.length > 0

  visiveis.forEach(tarefa => {
    const li = document.createElement('li')
    li.classList.add('fade-in')
    if (tarefa.done) li.classList.add('done')

    const check = document.createElement('input')
    check.type = 'checkbox'
    check.checked = tarefa.done
    check.addEventListener('change', () => {
      tarefa.done = check.checked
      salvarNoStorage()
      render()
    })

    const textoWrap = document.createElement('div')
    textoWrap.style.display = 'flex'
    textoWrap.style.flexDirection = 'column'
    textoWrap.style.gap = '2px'

    const span = document.createElement('span')
    span.className = 'texto'
    span.textContent = tarefa.texto
    span.title = 'Clique duas vezes para editar'

    const info = document.createElement('span')
    info.className = 'info'
    info.textContent = `Criado: ${formatarData(tarefa.createdAt)}`

    textoWrap.append(span, info)

    span.addEventListener('dblclick', () => {
      const inputEdit = document.createElement('input')
      inputEdit.type = 'text'
      inputEdit.value = tarefa.texto
      inputEdit.size = Math.max(10, tarefa.texto.length)

      function confirmar() {
        tarefa.texto = inputEdit.value.trim() || tarefa.texto
        salvarNoStorage()
        render()
      }

      inputEdit.addEventListener('blur', confirmar)
      inputEdit.addEventListener('keydown', e => {
        if (e.key === 'Enter') confirmar()
        if (e.key === 'Escape') render()
      })

      li.replaceChild(inputEdit, textoWrap)
      inputEdit.focus()
      inputEdit.selectionStart = inputEdit.selectionEnd = inputEdit.value.length
    })

    const botoes = document.createElement('div')
    botoes.className = 'botoes'
    const btnExcluir = document.createElement('button')
    btnExcluir.textContent = 'Excluir'
    btnExcluir.addEventListener('click', () => {
      if (!confirm('Excluir esta tarefa?')) return
      li.classList.add('removing')
      setTimeout(() => {
        tarefas = tarefas.filter(t => t.id !== tarefa.id)
        salvarNoStorage()
        render()
      }, 220)
    })
    botoes.appendChild(btnExcluir)

    li.append(check, textoWrap, botoes)
    lista.appendChild(li)
  })

  atualizarContagem()
  atualizarFiltros()
}

function adicionarTarefa() {
  const texto = campo.value.trim()
  if (!texto) { campo.focus(); return }

  if (tarefas.some(t => t.texto.toLowerCase() === texto.toLowerCase())) {
    alert('Essa tarefa já existe.')
    campo.focus()
    return
  }

  const nova = { id: gerarId(), texto, done: false, createdAt: Date.now() }
  tarefas.push(nova)
  salvarNoStorage()
  render()
  campo.value = ''
  campo.focus()
}

btnAdicionar.addEventListener('click', adicionarTarefa)
campo.addEventListener('keydown', e => { if (e.key === 'Enter') adicionarTarefa() })

filtros.forEach(btn => btn.addEventListener('click', () => {
  filtroAtual = btn.dataset.filtro
  salvarFiltro()
  render()
}))

btnMarcarTodas.addEventListener('click', () => {
  if (!tarefas.length) return
  const todasConcluidas = tarefas.every(t => t.done)

  tarefas = tarefas.map(t => ({
    ...t,
    done: !todasConcluidas
  }))

  salvarNoStorage()
  render()
})

btnLimparConcluidas.addEventListener('click', () => {
  if (!tarefas.some(t => t.done)) return
  if (!confirm('Remover todas as tarefas concluídas?')) return
  tarefas = tarefas.filter(t => !t.done)
  salvarNoStorage()
  render()
})

render()