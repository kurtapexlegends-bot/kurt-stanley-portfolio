import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { useReveal } from '../hooks/useReveal';
import { copyTextToClipboard } from '../utils/clipboard';
import { toast } from '../utils/toast';
import { getSafeFormEndpoint, safeHref, safeMailto } from '../utils/url';
import { ContactDirectInfo, type CopyState } from './contact/ContactDirectInfo';
import { ContactFallbackView } from './contact/ContactFallbackView';
import { ContactInquiryForm } from './contact/ContactInquiryForm';
import {
  formatInquiryText,
  INQUIRY_OPTIONS,
  useContactFormValidation,
  type SubmittedPayload,
} from './contact/useContactFormValidation';

export interface PrefillInquiry {
  type: string;
  serviceTitle: string;
  customMessage?: string;
  nonce: number;
}

interface ContactSectionProps {
  prefillInquiry?: PrefillInquiry | null;
}

type FormStatus = 'idle' | 'submitting' | 'sent' | 'fallback_ready' | 'error';

export function ContactSection({ prefillInquiry }: ContactSectionProps) {
  const {
    data: { contact, profile },
  } = usePortfolio();
  const { ref: revealRef, isVisible } = useReveal<HTMLDivElement>();

  const formRef = useRef<HTMLFormElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const messageInputRef = useRef<HTMLTextAreaElement>(null);
  const statusHeadingRef = useRef<HTMLHeadingElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const timeoutRef = useRef<number | undefined>(undefined);
  const announceTimerRef = useRef<number | undefined>(undefined);
  const submitAnnounceTimerRef = useRef<number | undefined>(undefined);
  const copyEmailTimerRef = useRef<number | undefined>(undefined);
  const copyInquiryTimerRef = useRef<number | undefined>(undefined);
  const statusRef = useRef<FormStatus>('idle');

  const [emailCopyState, setEmailCopyState] = useState<CopyState>('idle');
  const [inquiryCopyState, setInquiryCopyState] = useState<CopyState>('idle');
  const [mobileTab, setMobileTab] = useState<'direct' | 'form'>('direct');
  const [isMobileTabs, setIsMobileTabs] = useState(false);
  const [status, setStatus] = useState<FormStatus>('idle');
  useLayoutEffect(() => {
    statusRef.current = status;
  }, [status]);
  const [errorMessage, setErrorMessage] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const [submitted, setSubmitted] = useState<SubmittedPayload | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [inquiryType, setInquiryType] = useState(INQUIRY_OPTIONS[0]);
  const [message, setMessage] = useState('');

  const firstName = profile.name.trim().split(/\s+/)[0] || 'there';
  const githubHref = safeHref(contact.githubUrl);
  const linkedinHref = safeHref(contact.linkedinUrl);
  const endpointHref = getSafeFormEndpoint(contact.formEndpoint);
  const hasDirectEndpoint = Boolean(endpointHref);

  const abortInFlightSubmit = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    window.clearTimeout(timeoutRef.current);
    timeoutRef.current = undefined;
  };

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobileTabs(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!prefillInquiry) return;
    setMobileTab('form');
    const wasSent = statusRef.current === 'sent';
    abortInFlightSubmit();
    setStatus('idle');
    if (wasSent) {
      setSubmitted(null);
    }
    if (INQUIRY_OPTIONS.includes(prefillInquiry.type)) {
      setInquiryType(prefillInquiry.type);
    }
    setMessage((prev) =>
      wasSent ||
      prev.trim() === '' ||
      prev.startsWith('Interested in: ') ||
      prev.startsWith('Hi Kurt,')
        ? prefillInquiry.customMessage?.trim() ||
          `Interested in: ${prefillInquiry.serviceTitle}\n\n`
        : prev
    );
    window.requestAnimationFrame(() => {
      const msgEl = messageInputRef.current;
      if (!msgEl) return;
      if (
        wasSent ||
        msgEl.value.trim() === '' ||
        msgEl.value.startsWith('Interested in: ') ||
        msgEl.value.startsWith('Hi Kurt,')
      ) {
        msgEl.setCustomValidity('');
        msgEl.classList.remove('user-invalid-fallback');
        msgEl.setAttribute('aria-invalid', 'false');
        const baseHint = msgEl.dataset.hint ?? '';
        if (baseHint) {
          msgEl.setAttribute('aria-describedby', baseHint);
        } else {
          msgEl.removeAttribute('aria-describedby');
        }
      }
    });
  }, [prefillInquiry]);

  useEffect(() => {
    return () => {
      abortInFlightSubmit();
      window.clearTimeout(announceTimerRef.current);
      window.clearTimeout(submitAnnounceTimerRef.current);
      window.clearTimeout(copyEmailTimerRef.current);
      window.clearTimeout(copyInquiryTimerRef.current);
    };
  }, []);

  const isFormVisible = status === 'idle' || status === 'submitting';

  useEffect(() => {
    if (status === 'sent' || status === 'fallback_ready' || status === 'error') {
      statusHeadingRef.current?.focus();
    }
  }, [status]);

  useContactFormValidation(
    formRef,
    isFormVisible,
    announceTimerRef,
    setAnnouncement
  );

  const handleCopyEmail = async () => {
    window.clearTimeout(copyEmailTimerRef.current);
    setEmailCopyState('copied');
    setAnnouncement(`Copied ${contact.email} to clipboard.`);
    toast.success('Email copied to clipboard', {
      id: 'copy-email',
      description: contact.email,
    });
    copyEmailTimerRef.current = window.setTimeout(
      () => setEmailCopyState('idle'),
      2200
    );

    const ok = await copyTextToClipboard(contact.email);
    if (!ok) {
      window.clearTimeout(copyEmailTimerRef.current);
      setEmailCopyState('failed');
      setAnnouncement('Copy failed. Please select and copy the email manually.');
      toast.error('Unable to copy email', {
        id: 'copy-email',
        description: 'Select and copy the address manually.',
      });
      copyEmailTimerRef.current = window.setTimeout(
        () => setEmailCopyState('idle'),
        2600
      );
    }
  };

  const handleCopyInquiry = async () => {
    if (!submitted) return;
    window.clearTimeout(copyInquiryTimerRef.current);
    setInquiryCopyState('copied');
    setAnnouncement('Formatted message copied to clipboard.');
    toast.success('Formatted message copied', { id: 'copy-inquiry' });
    copyInquiryTimerRef.current = window.setTimeout(
      () => setInquiryCopyState('idle'),
      2200
    );

    const ok = await copyTextToClipboard(formatInquiryText(submitted));
    if (!ok) {
      window.clearTimeout(copyInquiryTimerRef.current);
      setInquiryCopyState('failed');
      setAnnouncement(
        'Copy failed. Please select and copy the formatted message manually.'
      );
      toast.error('Unable to copy message', { id: 'copy-inquiry' });
      copyInquiryTimerRef.current = window.setTimeout(
        () => setInquiryCopyState('idle'),
        2600
      );
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === 'submitting') return;
    const form = e.currentTarget;

    const nameInput = form.elements.namedItem('name') as HTMLInputElement | null;
    const msgInput = form.elements.namedItem(
      'message'
    ) as HTMLTextAreaElement | null;

    if (nameInput) {
      nameInput.setCustomValidity(
        name.trim().length < 2 ? 'Please enter your name.' : ''
      );
    }
    if (msgInput) {
      msgInput.setCustomValidity(
        message.trim().length < 10 ? 'Please include a short message.' : ''
      );
    }

    if (!form.checkValidity()) {
      const invalidFields = Array.from(
        form.querySelectorAll<
          HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >(':invalid')
      );
      invalidFields.forEach((field) => {
        field.classList.add('user-invalid-fallback');
        field.setAttribute('aria-invalid', 'true');
        const errorId = field.dataset.error;
        if (errorId) {
          const baseHint = field.dataset.hint ?? '';
          const parts = baseHint ? [baseHint, errorId] : [errorId];
          field.setAttribute('aria-describedby', parts.join(' '));
        }
      });
      invalidFields[0]?.focus();
      window.clearTimeout(announceTimerRef.current);
      window.clearTimeout(submitAnnounceTimerRef.current);
      setAnnouncement('');
      submitAnnounceTimerRef.current = window.setTimeout(() => {
        setAnnouncement(
          'Please fix the highlighted form fields before sending.'
        );
      }, 50);
      return;
    }

    const payload: SubmittedPayload = {
      name: name.trim(),
      email: email.trim(),
      inquiryType,
      message: message.trim(),
    };
    setSubmitted(payload);
    setErrorMessage('');

    const endpoint = getSafeFormEndpoint(contact.formEndpoint);
    if (!endpoint) {
      setStatus('fallback_ready');
      return;
    }

    abortInFlightSubmit();
    setStatus('submitting');
    const controller = new AbortController();
    abortControllerRef.current = controller;
    timeoutRef.current = window.setTimeout(() => controller.abort(), 11_500);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        credentials: 'omit',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (abortControllerRef.current !== controller) return;
      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }
      setName('');
      setEmail('');
      setInquiryType(INQUIRY_OPTIONS[0]);
      setMessage('');
      setStatus('sent');
      toast.success('Inquiry sent', {
        id: 'contact-submit',
        description: `${firstName} will reply shortly.`,
      });
    } catch {
      if (abortControllerRef.current !== controller) return;
      setErrorMessage(
        'Direct delivery failed. You can still open your email app or copy the formatted message below.'
      );
      setStatus('error');
      toast.error('Direct delivery failed', {
        id: 'contact-submit',
        description: 'Use the email fallback or copy option below.',
      });
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        window.clearTimeout(timeoutRef.current);
        timeoutRef.current = undefined;
      }
    }
  };

  const handleResetForm = () => {
    setName('');
    setEmail('');
    setInquiryType(INQUIRY_OPTIONS[0]);
    setMessage('');
    setSubmitted(null);
    setErrorMessage('');
    setStatus('idle');
    window.requestAnimationFrame(() => {
      nameInputRef.current?.focus();
    });
  };

  const handleEditMessage = () => {
    setStatus('idle');
    window.requestAnimationFrame(() => {
      nameInputRef.current?.focus();
    });
  };

  const directMailHref = safeMailto(contact.email);
  const preparedMailHref = submitted
    ? safeMailto(
        contact.email,
        `[${submitted.inquiryType}] from ${submitted.name}`,
        formatInquiryText(submitted)
      )
    : directMailHref;

  return (
    <section id="contact" className="section-deferred [--section-intrinsic-h:540px] relative overflow-x-clip bg-[#FCFCFB] py-12 dark:bg-[#09090B] sm:py-20">
      <span
        aria-hidden="true"
        className="scroll-divider-draw pointer-events-none absolute top-0 right-0 left-0 h-px bg-zinc-950/[0.08] dark:bg-white/[0.09]"
      />
      <div className="mx-auto max-w-5xl px-5 sm:px-6 xl:max-w-6xl xl:px-8 2xl:max-w-[1320px]">
        <div
          ref={revealRef}
          className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-start md:gap-8 lg:gap-12 xl:gap-14"
        >
          <ContactDirectInfo
            heading={contact.heading}
            subtext={contact.subtext}
            email={contact.email}
            directMailHref={directMailHref}
            githubHref={githubHref}
            linkedinHref={linkedinHref}
            emailCopyState={emailCopyState}
            onCopyEmail={handleCopyEmail}
            mobileTab={mobileTab}
            onMobileTabChange={setMobileTab}
            isMobileTabs={isMobileTabs}
            isVisible={isVisible}
          />

          <div
            id="contact-panel-form"
            role={isMobileTabs ? 'tabpanel' : undefined}
            aria-labelledby={isMobileTabs ? 'contact-tab-form' : undefined}
            className={`surface-card scroll-converge-trail ${isVisible ? 'reveal-visible' : ''} ${
              mobileTab === 'direct' ? 'hidden md:block' : 'block'
            } rounded-lg bg-white p-5 ring-1 ring-zinc-950/[0.085] dark:bg-[#111113] dark:ring-white/[0.11] sm:p-6 md:col-span-7 lg:col-span-8 lg:p-8`}
          >
            <div aria-live="polite" className="sr-only">
              {announcement}
            </div>

            {status !== 'idle' && status !== 'submitting' ? (
              <ContactFallbackView
                status={status}
                submitted={submitted}
                errorMessage={errorMessage}
                preparedMailHref={preparedMailHref}
                formattedInquiry={submitted ? formatInquiryText(submitted) : ''}
                inquiryCopyState={inquiryCopyState}
                statusHeadingRef={statusHeadingRef}
                onCopyInquiry={handleCopyInquiry}
                onEditMessage={handleEditMessage}
                onResetForm={handleResetForm}
              />
            ) : (
              <ContactInquiryForm
                formRef={formRef}
                nameInputRef={nameInputRef}
                messageInputRef={messageInputRef}
                firstName={firstName}
                name={name}
                email={email}
                inquiryType={inquiryType}
                message={message}
                isSubmitting={status === 'submitting'}
                hasDirectEndpoint={hasDirectEndpoint}
                onNameChange={setName}
                onEmailChange={setEmail}
                onInquiryTypeChange={setInquiryType}
                onMessageChange={setMessage}
                onSubmit={handleSubmit}
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
