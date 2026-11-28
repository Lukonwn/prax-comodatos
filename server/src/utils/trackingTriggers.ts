/** Todos os pontos do site/cadastro em que o administrador pode disparar um evento de conversão. */
export const TRACKING_GROUPS = [
  { slug: 'abrir', label: 'Botões que abrem o formulário (Solicitar comodato)' },
  { slug: 'catalogo', label: 'Catálogo de equipamentos' },
  { slug: 'form', label: 'Formulário de cadastro' },
  { slug: 'resultado', label: 'Resultado e pós-cadastro' },
] as const;

export interface TrackingTrigger { key: string; label: string; group: (typeof TRACKING_GROUPS)[number]['slug']; hint?: string; suggest?: { meta: string; tiktok: string } }

export const TRACKING_TRIGGERS: TrackingTrigger[] = [
  { key: 'cta_header', group: 'abrir', label: 'Botão "Solicitar comodato" — cabeçalho' },
  { key: 'cta_hero', group: 'abrir', label: 'Botão "Solicitar comodato" — topo da página (hero)' },
  { key: 'cta_bottom_nav', group: 'abrir', label: 'Botão "Solicitar" — barra inferior do celular' },
  { key: 'cta_menu', group: 'abrir', label: 'Botão "Solicitar comodato" — menu lateral do celular' },
  { key: 'cta_selection_bar', group: 'abrir', label: 'Botão "Solicitar" — barra de equipamentos selecionados' },
  { key: 'cta_product_detail', group: 'abrir', label: 'Botão "Solicitar comodato" — detalhe do equipamento' },
  { key: 'cta_how', group: 'abrir', label: 'Botão "Solicitar comodato" — seção Como funciona' },
  { key: 'cta_final', group: 'abrir', label: 'Botão "Solicitar comodato" — chamada final' },
  { key: 'cta_footer', group: 'abrir', label: 'Botão "Solicitar comodato" — rodapé' },

  { key: 'hero_explore', group: 'catalogo', label: 'Botão "Explorar equipamentos" (hero)' },
  { key: 'product_details', group: 'catalogo', label: 'Botão "Conhecer equipamento" (card do catálogo)' },
  { key: 'product_select', group: 'catalogo', label: 'Botão "Selecionar" (card do catálogo)', hint: 'Dispara só ao selecionar, não ao remover.' },
  { key: 'product_select_detail', group: 'catalogo', label: 'Botão "Selecionar equipamento" (detalhe do equipamento)' },

  { key: 'form_open', group: 'form', label: 'Formulário aberto', hint: 'Dispara quando a janela do cadastro abre, por qualquer botão.' },
  { key: 'form_step1_next', group: 'form', label: 'Etapa 1 concluída (Continuar — Identificação)', hint: 'Só dispara se os dados passarem na validação.' },
  { key: 'form_step2_next', group: 'form', label: 'Etapa 2 concluída (Continuar — Estabelecimento)' },
  { key: 'form_step3_next', group: 'form', label: 'Etapa 3 concluída (Continuar — Perfil comercial)' },
  { key: 'form_equipment_toggle', group: 'form', label: 'Equipamento selecionado dentro do formulário (etapa 4)' },
  { key: 'form_back', group: 'form', label: 'Botão "Voltar" do formulário' },
  { key: 'form_close', group: 'form', label: 'Botão "Fechar/Cancelar" do formulário' },
  { key: 'form_submit_click', group: 'form', label: 'Botão "Finalizar cadastro" (clique)', hint: 'Dispara no clique, mesmo que o envio falhe.' },
  { key: 'form_submit_success', group: 'form', label: 'Cadastro enviado com sucesso (confirmado pelo servidor)', hint: 'Recomendado como conversão principal.', suggest: { meta: 'Lead', tiktok: 'SubmitForm' } },

  { key: 'result_analysis_started', group: 'resultado', label: 'Tela de análise (roleta de 30 s) exibida' },
  { key: 'result_approved', group: 'resultado', label: 'Tela "Cadastro aprovado" exibida', suggest: { meta: 'CompleteRegistration', tiktok: 'CompleteRegistration' } },
  { key: 'result_pending', group: 'resultado', label: 'Tela "Cadastro recebido" (análise manual) exibida' },
  { key: 'result_rejected', group: 'resultado', label: 'Tela de cadastro recusado exibida' },
  { key: 'download_app_click', group: 'resultado', label: 'Botão "Baixar aplicativo" (clique)', suggest: { meta: 'Contact', tiktok: 'Download' } },
  { key: 'result_close', group: 'resultado', label: 'Botão "Fechar" da tela de resultado' },
  { key: 'whatsapp_click', group: 'resultado', label: 'Links "Falar pelo WhatsApp" (clique)' },
];

export const TRIGGER_KEYS = new Set(TRACKING_TRIGGERS.map((t) => t.key));

export const META_STANDARD_EVENTS = ['Lead', 'CompleteRegistration', 'Contact', 'SubmitApplication', 'InitiateCheckout', 'AddToCart', 'ViewContent', 'CustomizeProduct', 'FindLocation', 'Schedule', 'Search', 'Subscribe'];
export const TIKTOK_STANDARD_EVENTS = ['ClickButton', 'SubmitForm', 'CompleteRegistration', 'Contact', 'Download', 'AddToCart', 'ViewContent', 'InitiateCheckout', 'PlaceAnOrder', 'AddToWishlist', 'Search', 'Subscribe'];
