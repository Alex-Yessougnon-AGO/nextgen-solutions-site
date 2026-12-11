/* ------------------------------------------------------------------
   Coordonnées du site — À REMPLACER par les informations officielles.
   Aucune clé ni donnée sensible ne doit être stockée dans ce fichier.
   ------------------------------------------------------------------ */
export const site = {
  name: 'Next Gen Solutions',
  // Numéro WhatsApp Business au format international, sans + ni espaces.
  // Laisser vide tant que le numéro n'est pas confirmé : les boutons
  // renvoient alors vers le formulaire de contact, sans faux numéro.
  whatsapp: '',
  phoneDisplay: '',
  email: 'contact@nextgen.bj',
  city: 'Abomey-Calavi, Bénin',
  // Service d'envoi de formulaire (Formspree, Basin, etc.).
  // Laisser vide tant que l'endpoint n'est pas validé : le site bascule
  // alors sur l'envoi par e-mail prérempli et WhatsApp.
  formEndpoint: '',
  social: [
    { label: 'LinkedIn', href: '#', icon: 'linkedin' },
    { label: 'Facebook', href: '#', icon: 'facebook' },
    { label: 'Instagram', href: '#', icon: 'instagram' },
  ],
};

export function whatsappLink(message) {
  if (!site.whatsapp) return '#contact';
  const text = encodeURIComponent(
    message || 'Bonjour Next Gen Solutions, je souhaite parler de mon projet.'
  );
  return `https://wa.me/${site.whatsapp}?text=${text}`;
}

export const projectTypes = [
  'Logiciel sur mesure',
  'IA et automatisation',
  'Présence en ligne et réseaux sociaux',
  'Marchés publics informatiques',
  'Fintech et paiements numériques',
  'Autre besoin',
];
