/**
 * challenge.js — Anti-Snooze Math Challenge
 * Generates math puzzles. Alarm doesn't dismiss until correct answer chosen.
 * Wrong answer = alarm gets LOUDER. 😈
 */
const Challenge = (() => {
  let _active = false;
  let _answer = 0;
  let _wrongCount = 0;
  let _diff = 'medium';
  let _onSuccess = null;

  const generate = (diff) => {
    let a, b, op, ans;
    if(diff==='easy') {
      a = Math.floor(Math.random()*10)+1;
      b = Math.floor(Math.random()*10)+1;
      op = ['+','-'][Math.floor(Math.random()*2)];
      ans = op==='+' ? a+b : a-b;
      if(ans<0){ans=a+b;op='+';}
    } else if(diff==='medium') {
      a = Math.floor(Math.random()*12)+2;
      b = Math.floor(Math.random()*12)+2;
      op = ['×','+','-'][Math.floor(Math.random()*3)];
      ans = op==='×' ? a*b : op==='+' ? a+b : a-b;
      if(ans<0){ans=a+b;op='+';}
    } else { // hard
      a = Math.floor(Math.random()*20)+5;
      b = Math.floor(Math.random()*20)+5;
      const ops = ['×','+','-'];
      op = ops[Math.floor(Math.random()*3)];
      ans = op==='×' ? a*b : op==='+' ? a+b : a-b;
      if(ans<0){ans=a+b;op='+';}
      // Add third operand sometimes
      if(Math.random()>.5 && op!=='×') {
        const c=Math.floor(Math.random()*10)+1;
        a=`${a}${op}${c}`; ans=eval(a.replace('×','*'));
        op='+'; b=Math.floor(Math.random()*20)+1; ans+=b;
        // Show as: "a ? = ?" → just do two-term
        a=Math.floor(Math.random()*15)+5; b=Math.floor(Math.random()*12)+3;
        op='×'; ans=a*b;
      }
    }
    return { a, b, op, ans };
  };

  const makeOptions = (correct) => {
    const opts = new Set([correct]);
    const range = Math.max(Math.abs(correct)*0.3, 5);
    while(opts.size < 4) {
      let fake = correct + Math.floor((Math.random()-0.5)*range*2);
      if(fake===correct||fake<-99) continue;
      opts.add(fake);
    }
    return [...opts].sort(()=>Math.random()-.5);
  };

  return {
    start: (diff='medium', onSuccess) => {
      _active = true;
      _diff = diff;
      _onSuccess = onSuccess;
      _wrongCount = 0;
      Challenge.newQuestion();
      document.getElementById('challenge-box').classList.remove('hidden');
      document.getElementById('ring-actions').style.opacity = '0.35';
      document.getElementById('ring-actions').style.pointerEvents = 'none';
      document.getElementById('btn-dismiss').onclick = ()=>{ App.showToast('❌ Pehle math solve karo!'); };
    },

    newQuestion: () => {
      const {a,b,op,ans} = generate(_diff);
      _answer = ans;
      document.getElementById('challenge-eq').textContent = `${a} ${op} ${b} = ?`;
      const opts = makeOptions(ans);
      const container = document.getElementById('challenge-inputs');
      container.innerHTML = '';
      opts.forEach(opt => {
        const btn = document.createElement('button');
        btn.className = 'challenge-opt';
        btn.textContent = opt;
        btn.onclick = () => Challenge.attempt(opt, btn);
        container.appendChild(btn);
      });
    },

    attempt: (val, btn) => {
      if(!_active) return;
      if(val === _answer) {
        btn.classList.add('correct');
        _active = false;
        setTimeout(()=>{
          document.getElementById('challenge-box').classList.add('hidden');
          document.getElementById('ring-actions').style.opacity = '1';
          document.getElementById('ring-actions').style.pointerEvents = 'auto';
          document.getElementById('btn-dismiss').onclick = ()=>AlarmEngine.dismiss();
          if(_onSuccess) _onSuccess();
        }, 400);
      } else {
        _wrongCount++;
        btn.classList.add('wrong');
        setTimeout(()=>btn.classList.remove('wrong'), 400);
        AudioEng.punish(); // vol goes up!
        if(navigator.vibrate) navigator.vibrate([100,50,100,50,300]);
        document.getElementById('challenge-hint').textContent =
          _wrongCount>=2 ? `😤 ${_wrongCount} galat — alarm aur tej ho gaya!` : 'Galat! Volume badh gayi 😈';
        // Generate new question after 2 wrong
        if(_wrongCount>=2) { _wrongCount=0; setTimeout(()=>Challenge.newQuestion(),500); }
      }
    },

    stop: () => {
      _active = false;
      document.getElementById('challenge-box')?.classList.add('hidden');
    },
  };
})();
