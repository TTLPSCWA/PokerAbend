// Das URL-Fragment erreicht den Server nicht. Vor dem Login im lokalen Rücksprungziel erhalten.
'use strict';
const loginNext = document.querySelector('input[name="next"]');
if (loginNext && location.hash) loginNext.value = loginNext.value.split('#')[0] + location.hash;
document.querySelector('#login-language').innerHTML = I18n.selector();
const loginError = document.querySelector('.error');
const showError = () => { loginError.textContent = loginError.dataset.message && I18n.message(JSON.parse(loginError.dataset.message)); };
showError();
window.addEventListener('languagechange', showError);
window.addEventListener('languageerror', () => { loginError.textContent = 'English could not be loaded. Please check your connection.'; });
