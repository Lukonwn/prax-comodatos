import { ReactNode } from 'react';
import { Link } from 'react-router-dom';

function Page({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <div className="container-prax max-w-3xl py-16">
      <p className="eyebrow">PRAX COMODATOS</p>
      <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">{title}</h1>
      <p className="mt-2 text-sm text-petroleo/55">Última atualização: {updated}</p>
      <div className="mt-8 space-y-6 text-[0.95rem] leading-relaxed text-petroleo/85 [&_h2]:mb-2 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc">{children}</div>
      <Link to="/" className="btn-outline mt-12">Voltar ao início</Link>
    </div>
  );
}

export function Privacy() {
  return (
    <Page title="Política de Privacidade" updated="novembro de 2026">
      <p>Esta política explica como a PRAX COMODATOS (“PRAX”) trata os dados pessoais coletados neste site, em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018 — LGPD).</p>
      <h2>1. Dados que coletamos</h2>
      <p>Ao solicitar um comodato, coletamos: CNPJ, CEP e endereço do estabelecimento, nome do estabelecimento, e-mail, celular/WhatsApp, informações sobre o perfil comercial (faixa de faturamento, horário de funcionamento, restrições de entrega e observações) e os equipamentos de interesse. Também consultamos dados públicos de CNPJ e CEP em bases abertas (BrasilAPI) para pré-preencher o formulário e apoiar a análise cadastral.</p>
      <h2>2. Finalidades e bases legais</h2>
      <ul>
        <li>Analisar a solicitação e a elegibilidade cadastral (execução de procedimentos preliminares a contrato e legítimo interesse);</li>
        <li>Entrar em contato com você sobre a solicitação (procedimentos preliminares a contrato);</li>
        <li>Manter registros de auditoria das decisões tomadas (legítimo interesse e cumprimento de obrigação legal ou regulatória, quando aplicável);</li>
        <li>Garantir a segurança da plataforma e prevenir fraudes (legítimo interesse);</li>
        <li>Medir e otimizar campanhas de anúncios, quando você aceitar os cookies de publicidade (consentimento).</li>
      </ul>
      <h2>3. Decisões automatizadas</h2>
      <p>Solicitações podem ser aprovadas automaticamente quando o CNPJ consta como ativo e possui tempo mínimo de existência. A situação cadastral é obtida de fonte pública e pode apresentar defasagem em relação à Receita Federal. Nenhuma solicitação é recusada automaticamente: os demais casos seguem para análise humana. Você pode solicitar a revisão de qualquer decisão.</p>
      <h2>4. Compartilhamento</h2>
      <p>Não vendemos seus dados. Eles podem ser acessados por prestadores de serviço necessários à operação da plataforma (hospedagem e banco de dados) e por autoridades, quando exigido por lei.</p>
      <h2>5. Armazenamento e segurança</h2>
      <p>Os dados são mantidos em banco de dados protegido, com acesso restrito a pessoas autorizadas, conexões criptografadas e registro de ações administrativas. Mantemos os dados pelo tempo necessário às finalidades acima e às obrigações legais.</p>
      <h2>6. Seus direitos</h2>
      <p>Você pode solicitar confirmação de tratamento, acesso, correção, anonimização, portabilidade, eliminação, informação sobre compartilhamento e revogação do consentimento, conforme o art. 18 da LGPD, pelos canais de atendimento divulgados neste site, informando o número de protocolo.</p>
      <h2>7. Cookies</h2>
      <p>Cookies estritamente necessários são usados apenas na área administrativa para manter a sessão autenticada. Quando a PRAX ativa campanhas de anúncios, o site pode usar o Pixel da Meta (Facebook/Instagram) e o Pixel do TikTok para medir a eficácia dos anúncios e eventos como cliques em botões e envio do cadastro. Esses pixels só são carregados <strong>se você aceitar</strong> no aviso de cookies; você pode recusar e reabrir a escolha a qualquer momento em “Preferências de cookies”, no rodapé. Os eventos enviados não incluem seu CNPJ, e-mail ou telefone. As plataformas tratam os dados conforme suas próprias políticas.</p>
      <h2>8. Alterações</h2>
      <p>Podemos atualizar esta política. A data da última atualização estará sempre indicada nesta página.</p>
    </Page>
  );
}

export function Terms() {
  return (
    <Page title="Termos de Uso" updated="novembro de 2026">
      <p>Ao utilizar este site, você concorda com os termos abaixo.</p>
      <h2>1. Objeto</h2>
      <p>O site permite que estabelecimentos comerciais solicitem equipamentos em regime de comodato. O envio do formulário é uma <strong>solicitação</strong>, e não um contrato nem uma garantia de aprovação ou de disponibilidade de equipamentos.</p>
      <h2>2. Análise cadastral</h2>
      <p>Toda solicitação está sujeita à análise cadastral. Condições comerciais, prazos e disponibilidade são informados pela PRAX após a análise e dependem das regras vigentes à época.</p>
      <h2>3. Veracidade das informações</h2>
      <p>Você declara que as informações fornecidas são verdadeiras e que tem poderes para representar o estabelecimento. Informações falsas podem levar à recusa da solicitação.</p>
      <h2>4. Uso adequado</h2>
      <p>É proibido usar o site para fins ilícitos, tentar acessar áreas restritas, automatizar envios em massa ou comprometer a segurança da plataforma.</p>
      <h2>5. Propriedade intelectual</h2>
      <p>A marca PRAX, o logotipo e o conteúdo do site pertencem à PRAX COMODATOS e não podem ser reproduzidos sem autorização.</p>
      <h2>6. Privacidade</h2>
      <p>O tratamento de dados pessoais é descrito na <Link to="/privacidade" className="font-semibold underline decoration-cobre">Política de Privacidade</Link>.</p>
      <h2>7. Alterações</h2>
      <p>Estes termos podem ser atualizados a qualquer momento, com a nova versão publicada nesta página.</p>
    </Page>
  );
}
