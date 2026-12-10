/* ════════════════════════════════════════════════════════════
   T'NATURE · Formulaire de contact
   Validation dans la langue de la page, messages posés dans la page
   (jamais d'alert()), piège à robots, envoi en arrière-plan vers Web3Forms.

   Ce formulaire ne prend plus de réservation. Il portait la formule, les dates,
   le nombre de personnes et les prestations à cocher ; tout cela part dans
   l'application de gestion (décision du 20/10/2026). Il ne reste qu'une
   question.

   ENVOI (22/10/2026) : le <form> du gabarit porte `action`, `data-envoi="service"`
   et deux champs cachés, `access_key` et `subject`. La clé est la même que celle
   du panneau de réservation : les deux arrivent dans la même boîte et se
   distinguent par l'objet du message. Si `data-envoi` vaut autre chose que
   « service », le repli mailto: reprend la main.

   Pourquoi un envoi en arrière-plan et non un POST natif : un POST natif fait
   quitter le site au visiteur, qui atterrit sur la page de confirmation du
   service. Ici il reste sur la page et lit son remerciement à l'endroit où il
   a écrit. C'est la même mécanique que le panneau de réservation.
   ════════════════════════════════════════════════════════════ */
(function (window, document) {
  'use strict';
  var TN = window.TN = window.TN || {};

  var form = document.getElementById('form-contact');
  if (!form) return;

  var CONTACT = 'contact@obt-agency.fr';
  var TELEPHONE = '+33 4 90 65 61 10';

  /* La page anglaise porte <html lang="en">. Sans ce relevé, un visiteur
     anglophone recevait ses erreurs de saisie en français, sur une page
     entièrement traduite par ailleurs. */
  var EN = (document.documentElement.getAttribute('lang') || 'fr')
             .toLowerCase().indexOf('en') === 0;

  var MOTS = EN ? {
    champs: {
      'f-nom': 'your first and last name',
      'f-email': 'your email address',
      'f-tel': 'your telephone number',
      'f-message': 'your question'
    },
    coche: 'Please tick this box so that we can write back to you.',
    manque: function (quoi) { return 'Please enter ' + quoi + '.'; },
    ceChamp: 'this field',
    emailFaux: 'This email address does not look valid.',
    incomplet: 'The form is incomplete: the fields marked in pink need correcting.',
    envoiEnCours: 'Sending your question…',
    envoye: 'Thank you, your question has been sent. We will reply shortly.',
    rate: 'Sending failed. Please write to ' + CONTACT + ' or call ' + TELEPHONE + '.',
    mailtoObjet: 'Question from the Lauzes de Chabrillan website (mockup)',
    mailtoOuvert: 'Your email software is opening with your question ready to send. '
      + 'If nothing happens, write to ' + CONTACT + ' or call ' + TELEPHONE + '.',
    nom: 'Name', email: 'Email', tel: 'Telephone', question: 'Question'
  } : {
    champs: {
      'f-nom': 'votre nom et prénom',
      'f-email': 'votre adresse email',
      'f-tel': 'votre numéro de téléphone',
      'f-message': 'votre question'
    },
    coche: 'Merci de cocher cette case pour nous écrire.',
    manque: function (quoi) { return 'Merci d’indiquer ' + quoi + '.'; },
    ceChamp: 'ce champ',
    emailFaux: 'Cette adresse email ne semble pas valide.',
    incomplet: 'Le formulaire est incomplet : les champs signalés en rose '
      + 'demandent une correction.',
    envoiEnCours: 'Envoi de votre question…',
    envoye: 'Merci, votre question est envoyée. Nous vous répondons rapidement.',
    rate: 'L’envoi n’a pas fonctionné. Écrivez-nous à ' + CONTACT
      + ' ou appelez le ' + TELEPHONE + '.',
    mailtoObjet: 'Question depuis le site des Lauzes de Chabrillan (maquette)',
    mailtoOuvert: 'Votre logiciel de messagerie s’ouvre avec votre question préremplie. '
      + 'Si rien ne se passe, écrivez-nous à ' + CONTACT
      + ' ou appelez le ' + TELEPHONE + '.',
    nom: 'Nom', email: 'Email', tel: 'Téléphone', question: 'Question'
  };

  var zoneMessage = document.getElementById('form-message');
  var appat = form.querySelector('[name="_appat"]');
  var bouton = form.querySelector('button[type="submit"]');

  function erreurDe(champ) {
    return document.getElementById(champ.id + '-erreur');
  }

  function poserErreur(champ, texte) {
    var e = erreurDe(champ);
    if (e) e.textContent = texte;
    champ.setAttribute('aria-invalid', 'true');
  }

  function nettoyerErreur(champ) {
    var e = erreurDe(champ);
    if (e) e.textContent = '';
    champ.removeAttribute('aria-invalid');
  }

  function valideEmail(v) {
    // Volontairement permissif : on refuse l'évidemment faux, pas plus.
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  }

  function validerChamp(champ) {
    var v = (champ.value || '').trim();
    if (champ.hasAttribute('required')) {
      if (champ.type === 'checkbox' && !champ.checked) {
        poserErreur(champ, MOTS.coche);
        return false;
      }
      if (champ.type !== 'checkbox' && v === '') {
        poserErreur(champ, MOTS.manque(MOTS.champs[champ.id] || MOTS.ceChamp));
        return false;
      }
    }
    if (champ.type === 'email' && v !== '' && !valideEmail(v)) {
      poserErreur(champ, MOTS.emailFaux);
      return false;
    }
    nettoyerErreur(champ);
    return true;
  }

  var champs = Array.prototype.slice.call(
    form.querySelectorAll('input:not([type="hidden"]), textarea')
  ).filter(function (c) { return c.name !== '_appat'; });

  champs.forEach(function (champ) {
    champ.addEventListener('blur', function () { validerChamp(champ); });
    champ.addEventListener('input', function () {
      if (champ.getAttribute('aria-invalid') === 'true') validerChamp(champ);
    });
  });

  function messageInline(type, texte) {
    if (!zoneMessage) return;
    zoneMessage.setAttribute('data-type', type);
    zoneMessage.textContent = texte;
  }

  function saisie() {
    var d = {};
    champs.forEach(function (c) {
      if (c.type === 'checkbox') return;
      d[c.name] = (c.value || '').trim();
    });
    return d;
  }

  /* Repli mailto : un courriel prérempli, lisible tel quel. */
  function corpsMail(d) {
    var l = [MOTS.nom + ' : ' + (d['nom'] || ''), MOTS.email + ' : ' + (d['email'] || '')];
    if (d['telephone']) l.push(MOTS.tel + ' : ' + d['telephone']);
    if (d['message']) { l.push(''); l.push(MOTS.question + ' :'); l.push(d['message']); }
    return l.join('\n');
  }

  function envoyer() {
    var d = saisie();
    var donnees = new FormData(form);
    donnees.delete('_appat');
    /* `from_name` donne son nom à l'expéditeur affiché, `replyto` permet de
       répondre au visiteur d'un seul clic. Le panneau de réservation envoie
       exactement ces deux champs : les deux sortes de messages se répondent
       donc de la même façon. */
    donnees.set('from_name', d['nom'] || CONTACT);
    donnees.set('replyto', d['email'] || '');

    messageInline('', MOTS.envoiEnCours);
    if (bouton) bouton.disabled = true;

    return window.fetch(form.getAttribute('action'), {
      method: 'POST', body: donnees
    }).then(function (r) {
      return r.json().catch(function () { return { success: r.ok }; });
    }).then(function (reponse) {
      if (!reponse || reponse.success !== true) throw new Error('refus du service');
      messageInline('succes', MOTS.envoye);
      form.reset();
      champs.forEach(nettoyerErreur);
    }).catch(function () {
      /* On ne laisse jamais le visiteur devant un message vide : s'il n'y a pas
         eu d'envoi, on le dit et on redonne les deux autres moyens de joindre
         la maison. */
      messageInline('erreur', MOTS.rate);
    }).then(function () {
      if (bouton) bouton.disabled = false;
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    // Piège à robots : rempli = on ignore silencieusement.
    if (appat && appat.value !== '') return;

    var ok = true;
    champs.forEach(function (champ) { if (!validerChamp(champ)) ok = false; });
    if (!ok) {
      messageInline('erreur', MOTS.incomplet);
      var premier = form.querySelector('[aria-invalid="true"]');
      if (premier) premier.focus();
      return;
    }
    messageInline('', '');

    if (form.getAttribute('data-envoi') !== 'service' || !window.fetch) {
      var d = saisie();
      window.location.href = 'mailto:' + CONTACT
        + '?subject=' + encodeURIComponent(MOTS.mailtoObjet)
        + '&body=' + encodeURIComponent(corpsMail(d));
      messageInline('succes', MOTS.mailtoOuvert);
      return;
    }

    envoyer();
  });

  /* Appelé par modal.js quand on arrive depuis une fiche : on repart toujours
     d'un formulaire propre, pour qu'une question n'hérite pas de la précédente
     ni de l'erreur d'un envoi raté. */
  TN.form = {
    reinitialiser: function () {
      form.reset();
      champs.forEach(nettoyerErreur);
      messageInline('', '');
    }
  };
})(window, document);
