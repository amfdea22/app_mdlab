/* =========================================================
   MEDLAB Diagnósticos — Dados de referência (ilustrativos)
   Ajuste preços, contatos e convênios conforme a realidade.
   ========================================================= */
window.MEDLAB = window.MEDLAB || {};

MEDLAB.data = {
  unidade: {
    nome: 'MEDLAB Diagnósticos — Brasília Teimosa',
    endereco: 'Brasília Teimosa, Recife - PE',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Bras%C3%ADlia+Teimosa+Recife+PE',
    horario: [
      ['Segunda a sexta', '06:30 às 17:00'],
      ['Sábado', '06:30 às 11:00'],
      ['Domingo e feriados', 'Fechado']
    ],
    coletaJejum: 'Coletas em jejum: 06:30 às 10:30',
    telefone: '+558100000000',          // TODO: substituir pelo telefone real
    telefoneExibicao: '(81) 0000-0000',
    whatsapp: '5581900000000',          // TODO: substituir pelo WhatsApp real
    whatsappExibicao: '(81) 9 0000-0000',
    email: 'contato@medlab.exemplo'
  },

  // fasting: horas de jejum (0 = sem jejum) | prazo: dias úteis | amostra: sangue/urina/fezes
  exames: [
    { id: 'hemograma', nome: 'Hemograma completo', apelidos: 'exame de sangue anemia sangue completo', preco: 18, prazo: 1, jejum: 0, amostra: 'sangue', categoria: 'Rotina', preparo: 'Não exige jejum. Evite exercícios intensos 24h antes.' },
    { id: 'glicemia', nome: 'Glicemia em jejum', apelidos: 'açucar acucar glicose diabetes', preco: 10, prazo: 1, jejum: 8, amostra: 'sangue', categoria: 'Rotina', preparo: 'Jejum de 8 horas. Água liberada.' },
    { id: 'glicada', nome: 'Hemoglobina glicada (HbA1c)', apelidos: 'diabetes glicada a1c açucar', preco: 28, prazo: 2, jejum: 0, amostra: 'sangue', categoria: 'Diabetes', preparo: 'Não exige jejum.' },
    { id: 'lipidico', nome: 'Colesterol total e frações', apelidos: 'colesterol gordura hdl ldl perfil lipidico', preco: 25, prazo: 1, jejum: 12, amostra: 'sangue', categoria: 'Rotina', preparo: 'Jejum de 12 horas. Evite álcool por 72h e alimentos gordurosos na véspera.' },
    { id: 'triglicerides', nome: 'Triglicerídeos', apelidos: 'gordura triglicerideos', preco: 12, prazo: 1, jejum: 12, amostra: 'sangue', categoria: 'Rotina', preparo: 'Jejum de 12 horas. Evite álcool por 72h.' },
    { id: 'ureia', nome: 'Ureia', apelidos: 'rim rins funcao renal', preco: 10, prazo: 1, jejum: 0, amostra: 'sangue', categoria: 'Rotina', preparo: 'Não exige jejum.' },
    { id: 'creatinina', nome: 'Creatinina', apelidos: 'rim rins funcao renal', preco: 10, prazo: 1, jejum: 0, amostra: 'sangue', categoria: 'Rotina', preparo: 'Não exige jejum. Evite carne vermelha em excesso na véspera.' },
    { id: 'tgo-tgp', nome: 'TGO / TGP (transaminases)', apelidos: 'figado hepatico tgo tgp', preco: 20, prazo: 1, jejum: 4, amostra: 'sangue', categoria: 'Rotina', preparo: 'Jejum de 4 horas. Evite álcool por 72h.' },
    { id: 'acido-urico', nome: 'Ácido úrico', apelidos: 'gota acido urico', preco: 12, prazo: 1, jejum: 4, amostra: 'sangue', categoria: 'Rotina', preparo: 'Jejum de 4 horas.' },
    { id: 'tsh', nome: 'TSH', apelidos: 'tireoide tiroide hormonio', preco: 30, prazo: 2, jejum: 0, amostra: 'sangue', categoria: 'Hormonais', preparo: 'Não exige jejum. Se usa levotiroxina, colete antes de tomar o remédio.' },
    { id: 't4l', nome: 'T4 livre', apelidos: 'tireoide tiroide hormonio t4', preco: 30, prazo: 2, jejum: 0, amostra: 'sangue', categoria: 'Hormonais', preparo: 'Não exige jejum. Se usa levotiroxina, colete antes de tomar o remédio.' },
    { id: 'vitd', nome: 'Vitamina D (25-OH)', apelidos: 'vitamina d sol osso', preco: 65, prazo: 3, jejum: 0, amostra: 'sangue', categoria: 'Vitaminas', preparo: 'Não exige jejum.' },
    { id: 'b12', nome: 'Vitamina B12', apelidos: 'vitamina b12 cansaco', preco: 45, prazo: 3, jejum: 4, amostra: 'sangue', categoria: 'Vitaminas', preparo: 'Jejum de 4 horas.' },
    { id: 'ferritina', nome: 'Ferritina', apelidos: 'ferro anemia', preco: 35, prazo: 2, jejum: 4, amostra: 'sangue', categoria: 'Vitaminas', preparo: 'Jejum de 4 horas.' },
    { id: 'bhcg', nome: 'Beta HCG (gravidez)', apelidos: 'gravidez gestacao gravida beta', preco: 30, prazo: 1, jejum: 0, amostra: 'sangue', categoria: 'Mulher', preparo: 'Não exige jejum.' },
    { id: 'psa', nome: 'PSA total', apelidos: 'prostata homem', preco: 40, prazo: 2, jejum: 0, amostra: 'sangue', categoria: 'Homem', preparo: 'Evite relação sexual e exercício de bicicleta por 48h.' },
    { id: 'eas', nome: 'Urina tipo 1 (EAS)', apelidos: 'urina xixi infeccao urinaria eas sumario', preco: 12, prazo: 1, jejum: 0, amostra: 'urina', categoria: 'Urina e fezes', preparo: 'Primeira urina da manhã, jato médio. Veja o passo a passo em Preparo.' },
    { id: 'urocultura', nome: 'Urocultura com antibiograma', apelidos: 'urina cultura infeccao urinaria', preco: 25, prazo: 3, jejum: 0, amostra: 'urina', categoria: 'Urina e fezes', preparo: 'Frasco estéril, jato médio após higiene. Entregue em até 2h.' },
    { id: 'epf', nome: 'Parasitológico de fezes', apelidos: 'fezes verme verminose coco', preco: 15, prazo: 2, jejum: 0, amostra: 'fezes', categoria: 'Urina e fezes', preparo: 'Coletar em frasco próprio, sem contato com urina ou água do vaso.' },
    { id: 'vdrl', nome: 'VDRL (sífilis)', apelidos: 'sifilis ist dst', preco: 15, prazo: 2, jejum: 0, amostra: 'sangue', categoria: 'Infecciosas', preparo: 'Não exige jejum.' },
    { id: 'hiv', nome: 'Anti-HIV 1 e 2', apelidos: 'hiv aids ist dst', preco: 35, prazo: 2, jejum: 0, amostra: 'sangue', categoria: 'Infecciosas', preparo: 'Não exige jejum.' },
    { id: 'tipagem', nome: 'Tipagem sanguínea (ABO/Rh)', apelidos: 'tipo sanguineo grupo sangue', preco: 15, prazo: 1, jejum: 0, amostra: 'sangue', categoria: 'Rotina', preparo: 'Não exige jejum.' }
  ],

  checkups: [
    { id: 'basico', nome: 'Check-up Básico', tag: 'Rotina', descricao: 'O pacote mais pedido para consultas de rotina.', exames: ['hemograma', 'glicemia', 'lipidico', 'triglicerides', 'ureia', 'creatinina', 'eas'], desconto: 0.15, cor: '#0F4C81', img: 'img/checkup-basico.jpg' },
    { id: 'diabetes', nome: 'Controle do Diabetes', tag: 'Metabólico', descricao: 'Glicemia, hemoglobina glicada e função renal.', exames: ['glicemia', 'glicada', 'creatinina', 'eas'], desconto: 0.10, cor: '#1E88E5', img: 'img/hero-lab.jpg' },
    { id: 'tireoide', nome: 'Painel Tireoide', tag: 'Hormonal', descricao: 'Avaliação completa dos hormônios da tireoide.', exames: ['tsh', 't4l'], desconto: 0.10, cor: '#15803D', img: 'img/checkup-care.jpg' },
    { id: 'gestante', nome: 'Pré-natal (1º trimestre)', tag: 'Maternidade', descricao: 'Exames laboratoriais iniciais da gestação.', exames: ['hemograma', 'glicemia', 'tipagem', 'vdrl', 'hiv', 'eas', 'urocultura'], desconto: 0.15, cor: '#9D174D', img: 'img/checkup-mulher.jpg' },
    { id: 'homem40', nome: 'Saúde do Homem 40+', tag: 'Preventivo', descricao: 'Painel preventivo para homens a partir dos 40 anos.', exames: ['hemograma', 'glicemia', 'lipidico', 'psa', 'acido-urico', 'tgo-tgp'], desconto: 0.12, cor: '#334155', img: 'img/checkup-homem.jpg' },
    { id: 'vitaminas', nome: 'Vitaminas e Cansaço', tag: 'Bem-estar', descricao: 'Investigação de fadiga, ferritina e vitaminas essenciais.', exames: ['hemograma', 'ferritina', 'b12', 'vitd'], desconto: 0.10, cor: '#B45309', img: 'img/coleta-domiciliar.jpg' }
  ],

  // Lista ilustrativa — confirme os convênios realmente atendidos.
  convenios: [
    { nome: 'Particular', tipo: 'Pagamento direto', docs: 'Documento com foto e pedido médico (se houver)' },
    { nome: 'Hapvida', tipo: 'Plano de saúde', docs: 'Carteirinha, documento com foto e pedido médico' },
    { nome: 'Unimed Recife', tipo: 'Plano de saúde', docs: 'Carteirinha, documento com foto e pedido médico com autorização' },
    { nome: 'Bradesco Saúde', tipo: 'Plano de saúde', docs: 'Carteirinha, documento com foto e pedido médico' },
    { nome: 'SulAmérica', tipo: 'Plano de saúde', docs: 'Carteirinha, documento com foto e pedido médico' },
    { nome: 'Amil', tipo: 'Plano de saúde', docs: 'Carteirinha, documento com foto e pedido médico com senha' },
    { nome: 'Cassi', tipo: 'Autogestão', docs: 'Carteirinha, documento com foto e pedido médico' },
    { nome: 'Geap', tipo: 'Autogestão', docs: 'Carteirinha, documento com foto e pedido médico' },
    { nome: 'Sassepe', tipo: 'Servidor estadual', docs: 'Carteirinha, contracheque recente e pedido médico' },
    { nome: 'Camed', tipo: 'Plano de saúde', docs: 'Carteirinha, documento com foto e pedido médico' },
    { nome: 'Convênio Empresa Parceira', tipo: 'Empresas da região', docs: 'Crachá ou declaração da empresa e documento com foto' }
  ],

  bairrosDomiciliar: [
    { nome: 'Brasília Teimosa', taxa: 0 },
    { nome: 'Pina', taxa: 15 },
    { nome: 'Boa Viagem', taxa: 20 },
    { nome: 'Cabanga', taxa: 20 },
    { nome: 'Imbiribeira', taxa: 25 },
    { nome: 'São José', taxa: 25 }
  ],

  slots: {
    unidade: ['06:30', '07:00', '07:30', '08:00', '08:30', '09:00', '09:30', '10:00', '10:30'],
    domiciliar: ['06:30', '07:30', '08:30', '09:30']
  },

  coletaInstrucoes: {
    urina: {
      titulo: 'Urina tipo 1 (EAS) e Urocultura',
      passos: [
        'Lave bem as mãos com água e sabão.',
        'Higienize a região íntima apenas com água e sabão neutro. Enxágue e seque.',
        'Use, de preferência, a primeira urina da manhã (ou retenha por 2 horas).',
        'Despreze o primeiro jato no vaso sanitário.',
        'Colete o jato médio no frasco estéril, sem encostar a boca do frasco no corpo.',
        'Feche bem o frasco e escreva seu nome completo.',
        'Entregue no laboratório em até 2 horas (mantenha em local fresco).'
      ]
    },
    fezes: {
      titulo: 'Parasitológico de fezes',
      passos: [
        'Retire o frasco coletor na unidade MEDLAB ou adquira em farmácia.',
        'Evacue em recipiente limpo e seco, nunca diretamente no vaso sanitário.',
        'Evite contato da amostra com urina ou água do vaso.',
        'Com a pazinha do frasco, colete pequenas porções de diferentes pontos.',
        'Preencha até a marca indicada no frasco — sem exceder o volume.',
        'Feche bem e identifique com nome completo, data e hora da coleta.',
        'Entregue em até 24h. Se precisar aguardar, mantenha refrigerado (não congelar).'
      ]
    }
  },

  faq: [
    ['Preciso de cadastro para ver preços?', 'Não. Em "Buscar Exame" você vê preço, prazo e jejum sem cadastro. O cadastro só é pedido para agendar, enviar guia ou ver laudos.'],
    ['Posso beber água durante o jejum?', 'Sim. Água é liberada em todos os jejuns, salvo orientação médica diferente.'],
    ['Como recebo meu resultado?', 'Você recebe um alerta quando o laudo estiver pronto e pode ver no celular, baixar o PDF ou enviar direto ao seu médico.'],
    ['Posso agendar para minha mãe ou meu filho?', 'Sim. Cadastre-os em Perfil › Dependentes e Idosos e troque o perfil ativo antes de agendar.'],
    ['Meus dados estão seguros?', 'Seguimos a LGPD (Art. 11 — dados sensíveis de saúde). Você pode exportar ou excluir seus dados em Perfil › Meus Dados e LGPD.'],
    ['Esqueci o horário do jejum. E agora?', 'Ative o Lembrete Noturno em Preparo › Lembrete. Na véspera avisamos a hora de começar o jejum.']
  ]
};
