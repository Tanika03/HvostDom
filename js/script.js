document.addEventListener('DOMContentLoaded', () => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const fmt = n => n.toLocaleString('ru-RU') + ' ₽';

  /* === 1. Мобильное меню === */
  const burger = $('.burger');
  const toggleMenu = open => {
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
  };
  if (burger) {
    burger.addEventListener('click', () => toggleMenu(!document.body.classList.contains('menu-open')));
    $('.overlay').addEventListener('click', () => toggleMenu(false));
    $$('.nav__link').forEach(a => a.addEventListener('click', () => toggleMenu(false)));
  }

  /* === 2. Каталог: поиск и фильтры === */
  const filters = $('#filters');
  if (filters) {
    const pets = $$('.pet[data-type]');
    const apply = () => {
      const q = filters.search.value.trim().toLowerCase();
      const { type, age, trait } = filters;
      let shown = 0;
      pets.forEach(p => {
        const a = parseFloat(p.dataset.age);
        const okAge = !age.value || (age.value === 'lt2' && a < 2) || (age.value === 'mid' && a >= 2 && a <= 3) || (age.value === 'gt3' && a > 3);
        const ok = (!q || p.querySelector('.pet__name').textContent.toLowerCase().includes(q))
          && (!type.value || p.dataset.type === type.value)
          && okAge
          && (!trait.value || p.dataset.trait.split(' ').includes(trait.value));
        p.hidden = !ok;
        shown += ok;
      });
      $('#empty').hidden = shown > 0;
    };
    filters.addEventListener('submit', e => { e.preventDefault(); apply(); });
    filters.search.addEventListener('input', apply);
    $$('select', filters).forEach(s => s.addEventListener('change', apply));
  }

  /* === 3. Формы: маска телефона, проверка, ответ === */
  const phoneDigits = value => value.replace(/\D/g, '').replace(/^[78]/, '');
  $$('input[type=tel]').forEach(inp => {
    const validatePhone = () => {
      const digits = phoneDigits(inp.value);
      inp.setCustomValidity(digits.length === 10 ? '' : 'Введите полный номер телефона: 10 цифр после +7.');
    };
    inp.addEventListener('input', () => {
      let d = phoneDigits(inp.value).slice(0, 10);
      let r = '+7';
      if (d.length) r += ' (' + d.slice(0, 3);
      if (d.length > 3) r += ') ' + d.slice(3, 6);
      if (d.length > 6) r += '-' + d.slice(6, 8);
      if (d.length > 8) r += '-' + d.slice(8, 10);
      inp.value = r;
      validatePhone();
    });
    inp.addEventListener('blur', validatePhone);
  });
  // Не принимаем пробелы вместо имени и ограничиваем длину текстовых значений.
  $$('form.js-form input[type="text"], form.js-form textarea').forEach(inp => {
    const validateText = () => {
      const value = inp.value.trim();
      if (inp.required && !value) inp.setCustomValidity('Заполните это поле.');
      else if (value && value.length < 2 && inp.name !== 'promo') inp.setCustomValidity('Введите не менее двух символов.');
      else inp.setCustomValidity('');
    };
    inp.addEventListener('input', validateText);
    inp.addEventListener('blur', validateText);
  });

  const deliverySelect = document.querySelector('#checkout [name="delivery"]');
  const addressField = $('#address');
  const updateAddressRequirement = () => {
    if (!deliverySelect || !addressField) return;
    const delivery = $('[name="delivery"]:checked', $('#checkout'))?.value === 'Доставка';
    addressField.required = delivery;
    addressField.setCustomValidity(delivery && !addressField.value.trim() ? 'Укажите адрес доставки.' : '');
  };
  if (deliverySelect && addressField) {
    $$('#checkout [name="delivery"]').forEach(radio => radio.addEventListener('change', updateAddressRequirement));
    addressField.addEventListener('input', updateAddressRequirement);
    updateAddressRequirement();
  }

  $$('form.js-form').forEach(form => form.addEventListener('submit', e => {
    e.preventDefault();
    $$('input[type=tel]', form).forEach(inp => inp.dispatchEvent(new Event('blur')));
    if (form.id === 'checkout') updateAddressRequirement();
    $$('input[type="text"], textarea', form).forEach(inp => inp.dispatchEvent(new Event('blur')));
    if (!form.reportValidity()) return;
    const st = $('.form__status', form.closest('.card') || document);
    if (st) { st.hidden = false; st.textContent = form.dataset.ok || 'Это учебная демонстрация: данные не отправляются на сервер.'; }
    if (form.id === 'checkout') { localStorage.removeItem('cart'); }
    form.reset();
    $$('input[type=tel]', form).forEach(inp => inp.setCustomValidity(''));
  }));
  const petSelect = $('#pet');
  const wanted = new URLSearchParams(location.search).get('pet');
  if (petSelect && wanted) {
    const o = [...petSelect.options].find(x => x.text === wanted);
    if (o) petSelect.value = o.value;
  }

  /* === 4. Магазин и корзина === */
  const P = { 
    food: ['Сухой корм', 1290, 'img/korm.webp'], 
    ball: ['Игрушка-мячик', 390, 'img/myach2.webp'], 
    bed: ['Лежанка', 2480, 'img/lezhanka2.webp'], 
    collar: ['Ошейник', 750, 'img/osheinik.webp'] 
  };
  const load = () => {
    try {
      const data = JSON.parse(localStorage.getItem('cart') || 'null');
      if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
      return Object.fromEntries(Object.entries(data)
        .filter(([id, q]) => P[id] && Number.isFinite(Number(q)) && Number(q) > 0)
        .map(([id, q]) => [id, Math.min(99, Math.floor(Number(q)))]));
    } catch (error) {
      return null;
    }
  };
  const save = c => {
    try { localStorage.setItem('cart', JSON.stringify(c)); }
    catch (error) { console.warn('Не удалось сохранить корзину в этом браузере.'); }
  };

  $$('[data-add]').forEach(b => b.addEventListener('click', () => {
    const c = load() || {};
    c[b.dataset.add] = Math.min(99, (c[b.dataset.add] || 0) + 1);
    save(c);
    b.textContent = 'Добавлено ✓';
    setTimeout(() => (b.textContent = 'В корзину'), 1500);
  }));

  $$('[data-cat]').forEach(b => b.addEventListener('click', () => {
    const on = !b.classList.contains('pill--on');
    $$('[data-cat]').forEach(x => x.classList.remove('pill--on'));
    b.classList.toggle('pill--on', on);
    $$('.product[data-category]').forEach(p => (p.hidden = on && p.dataset.category !== b.dataset.cat));
  }));

  const list = $('#cart-list');
  if (list) {
    let disc = 0;
    const row = (id, q) => `<li class="ci" data-id="${id}" data-price="${P[id][1]}"><img class="ci__img" src="${P[id][2]}" alt="${P[id][0]}"><div class="ci__name"><h3>${P[id][0]}</h3><p>${fmt(P[id][1])} за шт.</p></div><div class="qty"><button type="button" data-q="-1" aria-label="Меньше">−</button><span>${q}</span><button type="button" data-q="1" aria-label="Больше">+</button></div><strong class="ci__total"></strong><button class="ci__del" type="button" aria-label="Удалить"><img src="img/close.svg" alt=""></button></li>`;
    const stored = load();
    if (stored) list.innerHTML = Object.entries(stored).filter(([id, q]) => P[id] && q > 0).map(([id, q]) => row(id, q)).join('');
    const calc = () => {
      let sum = 0, n = 0;
      $$('.ci', list).forEach(li => {
        const q = +$('.qty span', li).textContent, t = q * li.dataset.price;
        $('.ci__total', li).textContent = fmt(t);
        sum += t; n += q;
      });
      const d = Math.round(sum * disc), ship = sum ? 350 : 0;
      $('#sum-count').textContent = n;
      $('#sum-goods').textContent = fmt(sum);
      $('#sum-disc-row').hidden = !d;
      $('#sum-disc').textContent = '−' + fmt(d);
      $('#sum-ship').textContent = fmt(ship);
      $('#sum-total').textContent = fmt(sum - d + ship);
      $('#cart-empty').hidden = n > 0;
    };
    const persist = () => {
      const c = {};
      $$('.ci', list).forEach(li => (c[li.dataset.id] = +$('.qty span', li).textContent));
      save(c); calc();
    };
    list.addEventListener('click', e => {
      const li = e.target.closest('.ci');
      if (!li) return;
      const q = e.target.closest('[data-q]');
      if (q) {
        const s = $('.qty span', li);
        s.textContent = Math.min(99, Math.max(1, +s.textContent + +q.dataset.q));
        persist();
      } else if (e.target.closest('.ci__del')) { li.remove(); persist(); }
    });
    $('#promo-form').addEventListener('submit', e => {
      e.preventDefault();
      const code = $('#promo').value.trim().toUpperCase();
      const status = $('#promo-status');
      if (!code) {
        disc = 0;
        status.dataset.state = 'error';
        status.textContent = 'Введите промокод. Например, HVOST10.';
      } else if (code === 'HVOST10') {
        disc = 0.1;
        status.dataset.state = 'success';
        status.textContent = 'Промокод применён: скидка 10% на товары.';
      } else {
        disc = 0;
        status.dataset.state = 'error';
        status.textContent = 'Такого промокода нет. Проверьте написание.';
      }
      calc();
    });
    calc();
  }
});
