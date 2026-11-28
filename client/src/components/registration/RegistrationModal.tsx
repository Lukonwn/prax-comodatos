import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Modal } from '../Modal';
import { Icon } from '../Icon';
import { ResultView } from './ResultView';
import { Photo } from '../Photo';
import { equipmentSources } from '../../utils/photos';
import { api, ApiRequestError } from '../../services/api';
import { useEquipment } from '../../hooks/useEquipment';
import type { RegistrationStatus } from '../../types';
import { isValidCnpj, isValidEmail, isValidPhone, maskCep, maskCnpj, maskPhone, onlyDigits, REVENUE_OPTIONS, UFS } from '../../utils/format';

interface Form {
  cnpj: string; cep: string; tradeName: string;
  street: string; number: string; complement: string; neighborhood: string; city: string; state: string;
  email: string; phone: string; alreadyOpen: boolean | null;
  monthlyRevenue: string; openingHours: string; deliveryRestrictions: string; notes: string;
  equipmentIds: number[]; consent: boolean;
}
const EMPTY: Form = {
  cnpj: '', cep: '', tradeName: '', street: '', number: '', complement: '', neighborhood: '', city: '', state: '',
  email: '', phone: '', alreadyOpen: null, monthlyRevenue: '', openingHours: '', deliveryRestrictions: '', notes: '',
  equipmentIds: [], consent: false,
};
type Errors = Partial<Record<keyof Form, string>>;
type Lookup = 'idle' | 'loading' | 'ok' | 'manual';

const STEPS = ['Identificação', 'Estabelecimento', 'Perfil comercial', 'Equipamentos'];
const FIELD_STEP: Partial<Record<keyof Form, number>> = {
  cnpj: 0, cep: 0, tradeName: 0, street: 1, number: 1, complement: 1, neighborhood: 1, city: 1, state: 1, email: 1, phone: 1, alreadyOpen: 1,
  monthlyRevenue: 2, openingHours: 2, deliveryRestrictions: 2, notes: 2, equipmentIds: 3, consent: 3,
};

function validate(step: number, f: Form): Errors {
  const e: Errors = {};
  if (step === 0) {
    if (!isValidCnpj(f.cnpj)) e.cnpj = 'Informe um CNPJ válido.';
    if (onlyDigits(f.cep).length !== 8) e.cep = 'Informe um CEP válido (8 dígitos).';
    if (f.tradeName.trim().length < 2) e.tradeName = 'Informe o nome do estabelecimento.';
  }
  if (step === 1) {
    if (f.street.trim().length < 2) e.street = 'Informe o logradouro.';
    if (!f.number.trim()) e.number = 'Informe o número (ou S/N).';
    if (f.neighborhood.trim().length < 2) e.neighborhood = 'Informe o bairro.';
    if (f.city.trim().length < 2) e.city = 'Informe a cidade.';
    if (!UFS.includes(f.state)) e.state = 'Selecione o estado.';
    if (!isValidEmail(f.email)) e.email = 'Informe um e-mail válido.';
    if (!isValidPhone(f.phone)) e.phone = 'Informe um celular válido com DDD.';
    if (f.alreadyOpen === null) e.alreadyOpen = 'Informe se o estabelecimento já está aberto.';
  }
  if (step === 2) {
    if (!f.monthlyRevenue) e.monthlyRevenue = 'Selecione uma faixa de faturamento.';
    if (f.openingHours.trim().length < 3) e.openingHours = 'Informe o horário de funcionamento.';
  }
  if (step === 3) {
    if (!f.equipmentIds.length) e.equipmentIds = 'Selecione ao menos um equipamento.';
    if (!f.consent) e.consent = 'É necessário aceitar a Política de Privacidade para enviar.';
  }
  return e;
}

export function RegistrationModal({ open, onClose, selected: selectedIds, setSelected }: { open: boolean; onClose: () => void; selected: number[]; setSelected: (ids: number[]) => void }) {
  const [step, setStep] = useState(0);
  const [formState, setForm] = useState<Form>(EMPTY);
  // A seleção de equipamentos vive no contexto: pode ser feita no catálogo antes de abrir o formulário.
  const form: Form = { ...formState, equipmentIds: selectedIds };
  const [errors, setErrors] = useState<Errors>({});
  const [cnpjLookup, setCnpjLookup] = useState<Lookup>('idle');
  const [cepLookup, setCepLookup] = useState<Lookup>('idle');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [result, setResult] = useState<{ status: RegistrationStatus; protocol: string } | null>(null);
  const { items, categories, loading: eqLoading, error: eqError } = useEquipment();
  const lookupSeq = useRef({ cnpj: 0, cep: 0 });
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => { bodyRef.current?.scrollTo({ top: 0 }); }, [step, result]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    if (k === 'equipmentIds') setSelected(v as number[]);
    else setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => (e[k] ? { ...e, [k]: undefined } : e));
  };

  const lookupCnpj = useCallback(async (cnpj: string) => {
    const seq = ++lookupSeq.current.cnpj;
    setCnpjLookup('loading');
    try {
      const d = await api.get<{ tradeName: string | null; address: Record<string, string | null> }>(`/api/cnpj/${cnpj}`);
      if (seq !== lookupSeq.current.cnpj) return;
      setForm((f) => ({
        ...f,
        tradeName: f.tradeName || d.tradeName || '',
        cep: f.cep || (d.address.cep ? maskCep(d.address.cep) : ''),
        street: f.street || d.address.street || '',
        number: f.number || d.address.number || '',
        complement: f.complement || d.address.complement || '',
        neighborhood: f.neighborhood || d.address.neighborhood || '',
        city: f.city || d.address.city || '',
        state: f.state || d.address.state || '',
      }));
      setCnpjLookup('ok');
    } catch (err) {
      if (seq === lookupSeq.current.cnpj) setCnpjLookup(err instanceof ApiRequestError && err.manual ? 'manual' : 'manual');
    }
  }, []);

  const lookupCep = useCallback(async (cep: string) => {
    const seq = ++lookupSeq.current.cep;
    setCepLookup('loading');
    try {
      const d = await api.get<{ street: string | null; neighborhood: string | null; city: string | null; state: string | null }>(`/api/cep/${cep}`);
      if (seq !== lookupSeq.current.cep) return;
      setForm((f) => ({ ...f, street: d.street || f.street, neighborhood: d.neighborhood || f.neighborhood, city: d.city || f.city, state: d.state || f.state }));
      setCepLookup('ok');
    } catch {
      if (seq === lookupSeq.current.cep) setCepLookup('manual');
    }
  }, []);

  const onCnpj = (raw: string) => {
    const masked = maskCnpj(raw);
    set('cnpj', masked);
    if (isValidCnpj(masked)) lookupCnpj(masked.replace(/[^0-9A-Z]/g, ''));
    else setCnpjLookup('idle');
  };
  const onCep = (raw: string) => {
    const masked = maskCep(raw);
    set('cep', masked);
    if (onlyDigits(masked).length === 8) lookupCep(onlyDigits(masked));
    else setCepLookup('idle');
  };

  const next = () => {
    const e = validate(step, form);
    setErrors(e);
    if (Object.keys(e).length) return;
    setStep((s) => s + 1);
  };

  const submit = async () => {
    // valida todas as etapas antes de enviar
    for (let s = 0; s < STEPS.length; s++) {
      const e = validate(s, form);
      if (Object.keys(e).length) { setErrors(e); setStep(s); return; }
    }
    setSubmitting(true);
    setServerError('');
    try {
      const r = await api.post<{ protocol: string; status: RegistrationStatus }>('/api/registrations', {
        ...form, alreadyOpen: form.alreadyOpen === true, cnpj: form.cnpj.replace(/[^0-9A-Z]/g, ''),
      });
      setResult(r);
      setForm(EMPTY);
      setSelected([]);
      setStep(0);
      setCnpjLookup('idle');
      setCepLookup('idle');
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.fields.length) {
          const mapped: Errors = {};
          let first = 99;
          for (const fe of err.fields) {
            const key = fe.path.split('.')[0] as keyof Form;
            mapped[key] = fe.message;
            first = Math.min(first, FIELD_STEP[key] ?? 0);
          }
          setErrors(mapped);
          if (first !== 99) setStep(first);
        }
        setServerError(err.message);
      } else setServerError('Não foi possível enviar. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  const close = () => { onClose(); if (result) setResult(null); };
  const toggleEquipment = (id: number) =>
    set('equipmentIds', form.equipmentIds.includes(id) ? form.equipmentIds.filter((x) => x !== id) : [...form.equipmentIds, id]);
  const selected = items.filter((i) => form.equipmentIds.includes(i.id));
  const catLabel = (slug: string) => categories.find((c) => c.slug === slug)?.label ?? slug;

  return (
    <Modal open={open} onClose={close} title="Solicitar comodato" wide hideClose={Boolean(result)}>
      {result ? (
        <div ref={bodyRef} className="overflow-y-auto"><ResultView {...result} onClose={close} /></div>
      ) : (
        <>
          <header className="bg-petroleo px-5 pb-5 pt-5 text-branco sm:px-8">
            <p className="eyebrow">Solicitar comodato</p>
            <h2 className="mt-1 pr-10 text-xl font-extrabold sm:text-2xl">{STEPS[step]}</h2>
            <ol className="mt-4 flex items-center gap-2" aria-label="Progresso do cadastro">
              {STEPS.map((label, i) => (
                <li key={label} className="flex flex-1 items-center gap-2" aria-current={i === step ? 'step' : undefined}>
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${i < step ? 'bg-cobre text-petroleo' : i === step ? 'bg-branco text-petroleo' : 'bg-white/15 text-branco/70'}`}>
                    {i < step ? <Icon name="check" size={14} strokeWidth={3} /> : i + 1}
                  </span>
                  <span className={`hidden text-xs font-semibold md:block ${i === step ? 'text-branco' : 'text-branco/60'}`}>{label}</span>
                  {i < STEPS.length - 1 && <span className={`h-0.5 flex-1 rounded ${i < step ? 'bg-cobre' : 'bg-white/15'}`} />}
                </li>
              ))}
            </ol>
            <p className="mt-3 text-xs text-branco/60 md:hidden">Etapa {step + 1} de {STEPS.length}</p>
          </header>

          <div ref={bodyRef} className="flex-1 overflow-y-auto px-5 py-6 sm:px-8">
            {step === 0 && (
              <div className="space-y-5">
                <Field label="CNPJ" error={errors.cnpj} hint={cnpjLookup === 'loading' ? 'Consultando dados do CNPJ…' : cnpjLookup === 'ok' ? 'Dados localizados e preenchidos. Confira as informações.' : cnpjLookup === 'manual' ? 'Não foi possível consultar agora. Preencha os dados manualmente.' : 'Aceita CNPJ numérico e alfanumérico.'}>
                  <input className="field" inputMode="text" autoComplete="off" placeholder="00.000.000/0000-00" value={form.cnpj} onChange={(e) => onCnpj(e.target.value)} aria-invalid={!!errors.cnpj} />
                </Field>
                <Field label="CEP" error={errors.cep} hint={cepLookup === 'loading' ? 'Buscando endereço…' : cepLookup === 'ok' ? 'Endereço localizado.' : cepLookup === 'manual' ? 'CEP não localizado. Preencha o endereço manualmente.' : undefined}>
                  <input className="field" inputMode="numeric" autoComplete="postal-code" placeholder="00000-000" value={form.cep} onChange={(e) => onCep(e.target.value)} aria-invalid={!!errors.cep} />
                </Field>
                <Field label="Nome do estabelecimento" error={errors.tradeName}>
                  <input className="field" autoComplete="organization" value={form.tradeName} onChange={(e) => set('tradeName', e.target.value)} maxLength={150} />
                </Field>
              </div>
            )}

            {step === 1 && (
              <div className="grid gap-5 sm:grid-cols-6">
                <Field className="sm:col-span-4" label="Logradouro" error={errors.street}><input className="field" autoComplete="address-line1" value={form.street} onChange={(e) => set('street', e.target.value)} /></Field>
                <Field className="sm:col-span-2" label="Número" error={errors.number}><input className="field" value={form.number} onChange={(e) => set('number', e.target.value)} maxLength={20} /></Field>
                <Field className="sm:col-span-3" label="Complemento (opcional)"><input className="field" value={form.complement} onChange={(e) => set('complement', e.target.value)} maxLength={100} /></Field>
                <Field className="sm:col-span-3" label="Bairro" error={errors.neighborhood}><input className="field" value={form.neighborhood} onChange={(e) => set('neighborhood', e.target.value)} /></Field>
                <Field className="sm:col-span-4" label="Cidade" error={errors.city}><input className="field" value={form.city} onChange={(e) => set('city', e.target.value)} /></Field>
                <Field className="sm:col-span-2" label="Estado" error={errors.state}>
                  <select className="field" value={form.state} onChange={(e) => set('state', e.target.value)}>
                    <option value="">UF</option>{UFS.map((u) => <option key={u}>{u}</option>)}
                  </select>
                </Field>
                <Field className="sm:col-span-3" label="E-mail" error={errors.email}><input className="field" type="email" autoComplete="email" value={form.email} onChange={(e) => set('email', e.target.value)} maxLength={200} /></Field>
                <Field className="sm:col-span-3" label="Celular / WhatsApp" error={errors.phone}><input className="field" inputMode="tel" autoComplete="tel-national" placeholder="(00) 00000-0000" value={form.phone} onChange={(e) => set('phone', maskPhone(e.target.value))} /></Field>
                <fieldset className="sm:col-span-6">
                  <legend className="field-label">O estabelecimento já está aberto?</legend>
                  <div className="flex gap-3">
                    {[{ v: true, l: 'Sim, já está aberto' }, { v: false, l: 'Não, ainda vai abrir' }].map((o) => (
                      <label key={String(o.v)} className={`flex flex-1 cursor-pointer items-center gap-2 rounded-prax border px-4 py-3 text-sm font-semibold transition ${form.alreadyOpen === o.v ? 'border-cobre bg-cobre-100' : 'border-petroleo/20 bg-white hover:border-petroleo/40'}`}>
                        <input type="radio" name="alreadyOpen" className="accent-[#C58B55]" checked={form.alreadyOpen === o.v} onChange={() => set('alreadyOpen', o.v)} /> {o.l}
                      </label>
                    ))}
                  </div>
                  {errors.alreadyOpen && <p className="field-error">{errors.alreadyOpen}</p>}
                </fieldset>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <Field label="Faturamento bruto médio mensal" error={errors.monthlyRevenue}>
                  <select className="field" value={form.monthlyRevenue} onChange={(e) => set('monthlyRevenue', e.target.value)}>
                    <option value="">Selecione uma faixa</option>
                    {REVENUE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </Field>
                <Field label="Horário de funcionamento" error={errors.openingHours} hint="Ex.: Segunda a sábado, das 8h às 20h; domingo, das 8h às 13h.">
                  <input className="field" value={form.openingHours} onChange={(e) => set('openingHours', e.target.value)} maxLength={200} />
                </Field>
                <Field label="Restrições para entregas (opcional)" hint="Ex.: horários permitidos, acesso por escada, limite de altura da porta.">
                  <textarea className="field min-h-[84px]" value={form.deliveryRestrictions} onChange={(e) => set('deliveryRestrictions', e.target.value)} maxLength={500} />
                </Field>
                <Field label="Observações adicionais (opcional)">
                  <textarea className="field min-h-[84px]" value={form.notes} onChange={(e) => set('notes', e.target.value)} maxLength={1000} />
                </Field>
              </div>
            )}

            {step === 3 && (
              <div>
                <p className="text-sm text-petroleo/70">Selecione um ou mais equipamentos de interesse.</p>
                {eqLoading && <p className="mt-6 text-sm text-petroleo/60">Carregando equipamentos…</p>}
                {eqError && <p className="field-error mt-6">Não foi possível carregar os equipamentos. Feche e tente novamente.</p>}
                <ul className="mt-4 grid gap-4 sm:grid-cols-2" data-testid="equipment-options">
                  {items.map((it) => {
                    const on = form.equipmentIds.includes(it.id);
                    return (
                      <li key={it.id}>
                        <button type="button" role="checkbox" aria-checked={on} onClick={() => toggleEquipment(it.id)} data-testid={`eq-${it.id}`}
                          className={`group relative flex h-full w-full flex-col overflow-hidden rounded-xl border-2 bg-white text-left transition ${on ? 'border-cobre shadow-lift' : 'border-petroleo/10 hover:border-petroleo/30'}`}>
                          <span className="block aspect-[4/3] w-full overflow-hidden bg-gradient-to-b from-white to-areia/70 p-2">
                            <Photo srcs={equipmentSources(it)} alt={it.name} />
                          </span>
                          <span className="flex flex-1 flex-col border-t border-petroleo/10 p-3.5">
                            <span className="text-sm font-bold leading-snug">{it.name}</span>
                            <span className="mt-1 text-xs leading-relaxed text-petroleo/65">{it.description}</span>
                            <span className={`mt-3 inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${on ? 'bg-cobre text-petroleo' : 'bg-petroleo/5 text-petroleo/70'}`}>{on ? <><Icon name="check" size={13} strokeWidth={3} /> Selecionado</> : 'Toque para selecionar'}</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {errors.equipmentIds && <p className="field-error mt-3">{errors.equipmentIds}</p>}

                <section className="mt-6 rounded-xl bg-areia/60 p-4" aria-live="polite" data-testid="selection-summary">
                  <h3 className="text-sm font-bold">Resumo da sua seleção ({selected.length})</h3>
                  {selected.length ? (
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {selected.map((s) => (
                        <li key={s.id} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold shadow-sm">
                          {s.name}<span className="text-petroleo/40">· {catLabel(s.category).split(' ').slice(0, 2).join(' ')}</span>
                          <button type="button" onClick={() => toggleEquipment(s.id)} aria-label={`Remover ${s.name}`} className="rounded-full p-0.5 hover:bg-petroleo/10"><Icon name="x" size={12} /></button>
                        </li>
                      ))}
                    </ul>
                  ) : <p className="mt-1 text-xs text-petroleo/60">Nenhum equipamento selecionado ainda.</p>}
                </section>

                <label className="mt-5 flex cursor-pointer items-start gap-3 text-sm">
                  <input type="checkbox" className="mt-1 h-4 w-4 accent-[#C58B55]" checked={form.consent} onChange={(e) => set('consent', e.target.checked)} />
                  <span>
                    Li e aceito a <Link to="/privacidade" target="_blank" className="font-semibold underline decoration-cobre underline-offset-2">Política de Privacidade</Link> e os{' '}
                    <Link to="/termos" target="_blank" className="font-semibold underline decoration-cobre underline-offset-2">Termos de Uso</Link>, e autorizo o tratamento dos meus dados para análise desta solicitação. A aprovação depende de análise cadastral.
                  </span>
                </label>
                {errors.consent && <p className="field-error">{errors.consent}</p>}
                {serverError && <p role="alert" className="mt-4 rounded-prax bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{serverError}</p>}
              </div>
            )}
          </div>

          <footer className="flex items-center justify-between gap-3 border-t border-petroleo/10 bg-white px-5 py-4 sm:px-8">
            <button type="button" className="btn-outline" onClick={() => (step === 0 ? close() : setStep(step - 1))} disabled={submitting}>
              <Icon name="arrowLeft" size={16} /> {step === 0 ? 'Cancelar' : 'Voltar'}
            </button>
            {step < STEPS.length - 1 ? (
              <button type="button" className="btn-primary" onClick={next}>Continuar <Icon name="arrowRight" size={16} /></button>
            ) : (
              <button type="button" className="btn-primary" onClick={submit} disabled={submitting} data-testid="submit-registration">
                {submitting ? 'Enviando…' : 'Finalizar cadastro'}
              </button>
            )}
          </footer>
        </>
      )}
    </Modal>
  );
}

function Field({ label, error, hint, children, className = '' }: { label: string; error?: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="field-label">{label}</span>
      {children}
      {error ? <p className="field-error" role="alert">{error}</p> : hint ? <p className="mt-1 text-xs text-petroleo/55">{hint}</p> : null}
    </label>
  );
}
