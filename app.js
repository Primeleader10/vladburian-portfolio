/* A small stand-in for the canvas runtime: the blocks keep their own code unchanged.
   It understands {{ value }} holes, <sc-if>, ref="{{ x }}", onClick="{{ fn }}" and setState. */
var BLOCKS = {};
class DCLogic {
  constructor(props) { this.props = props || {}; this.state = this.state || {}; }
  setState(u) {
    var prev = Object.assign({}, this.state);
    Object.assign(this.state, typeof u === 'function' ? u(this.state, this.props) : u);
    if (this.__render) this.__render();
    if (this.componentDidUpdate) this.componentDidUpdate(this.props, prev);
  }
}
(function () {
  var HOLE = /\{\{\s*([\w$]+)\s*\}\}/g, ONE = /^\{\{\s*([\w$]+)\s*\}\}$/;
  function lit(k, v) { return k === 'true' ? true : k === 'false' ? false : v[k]; }
  function fill(t, v) { return t.replace(HOLE, function (_, k) { var x = lit(k, v); return x == null ? '' : String(x); }); }
  window.mountDC = function (root, Comp, props) {
    var c = new Comp(props), vals = function () { return c.renderVals ? c.renderVals() : {}; }, v = vals();
    // conditionals are decided once, from the props
    Array.prototype.slice.call(root.querySelectorAll('sc-if')).reverse().forEach(function (n) {
      var m = ONE.exec((n.getAttribute('value') || '').trim()), show = m ? !!lit(m[1], v) : false;
      if (show) { while (n.firstChild) n.parentNode.insertBefore(n.firstChild, n); }
      n.parentNode.removeChild(n);
    });
    var binds = [], els = [root].concat(Array.prototype.slice.call(root.querySelectorAll('*')));
    els.forEach(function (el) {
      Array.prototype.slice.call(el.attributes).forEach(function (a) {
        if (a.value.indexOf('{{') < 0) return;
        var m = ONE.exec(a.value.trim()), name = a.name;
        if (name === 'ref' && m) { if (v[m[1]]) v[m[1]].current = el; el.removeAttribute(name); return; }
        if (/^on/i.test(name) && m) {
          var key = m[1]; el.removeAttribute(name);
          el.addEventListener(name.slice(2).toLowerCase(), function (e) { var f = vals()[key]; if (typeof f === 'function') f(e); });
          return;
        }
        if (name === 'style') {
          // only the declarations with holes are updated, so styles set by the code stay
          a.value.split(';').forEach(function (d) {
            if (d.indexOf('{{') < 0) return; var i = d.indexOf(':');
            binds.push({ el: el, prop: d.slice(0, i).trim(), tpl: d.slice(i + 1).trim() });
          });
          el.setAttribute('style', a.value.split(';').filter(function (d) { return d.indexOf('{{') < 0; }).join(';'));
          return;
        }
        binds.push({ el: el, attr: name, tpl: a.value });
      });
    });
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), t;
    while ((t = walker.nextNode())) if (t.nodeValue.indexOf('{{') >= 0) binds.push({ node: t, tpl: t.nodeValue });
    c.__render = function () {
      var v = vals();
      binds.forEach(function (b) {
        var s = fill(b.tpl, v);
        if (b.node) { if (b.node.nodeValue !== s) b.node.nodeValue = s; }
        else if (b.prop) b.el.style.setProperty(b.prop, s.replace(/\s*!important$/, ''));
        else if (b.el.getAttribute(b.attr) !== s) b.el.setAttribute(b.attr, s);
      });
    };
    c.__render();
    if (c.componentDidMount) c.componentDidMount();
    return c;
  };
  window.start = function () {
    var phone = window.matchMedia('(max-width: 700px)').matches, live = {};
    // only the loader that fits the screen runs; the other is removed
    var drop = document.getElementById(phone ? 'b-loader-d' : 'b-loader-p'); if (drop) drop.parentNode.removeChild(drop);
    Object.keys(BLOCKS).forEach(function (id) {
      var host = document.getElementById('b-' + id); if (!host) return;
      try { live[id] = mountDC(host, BLOCKS[id].make(), BLOCKS[id].props); } catch (e) { console.error(id, e); }
    });
    // the loading screen plays once, then fades away and lets the page scroll
    var loader = document.querySelector('.loader'), calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var key = loader ? loader.id.slice(2) : null, secs = key && BLOCKS[key] ? BLOCKS[key].props.seconds : 4;
    function finish() {
      if (!loader) return; var wipe = document.querySelector('.wipe');
      loader.classList.add('done'); if (wipe) wipe.classList.add('go'); document.documentElement.classList.remove('loading');
      setTimeout(function () { var c = live[key]; if (c && c.componentWillUnmount) c.componentWillUnmount(); if (loader.parentNode) loader.parentNode.removeChild(loader); if (wipe && wipe.parentNode) wipe.parentNode.removeChild(wipe); window.dispatchEvent(new Event('resize')); }, 2100);
    }
    setTimeout(finish, calm ? 300 : secs * 1000 + 700);
    var foot = document.getElementById('b-contact');
    var past = function () {
      var h = document.documentElement; h.classList.toggle('past', window.scrollY > window.innerHeight * 0.6);
      /* the footer carries the same links, so the bar steps away when it arrives */
      if (foot) h.classList.toggle('red', foot.getBoundingClientRect().top < 110);
    };
    window.addEventListener('scroll', past, { passive: true }); past();
  };
})();
