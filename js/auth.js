
(()=>{
 const cfg=window.CREATORINDEX_CONFIG;
 if(!cfg?.supabaseUrl||!cfg?.supabasePublishableKey){document.getElementById('authMsg').textContent='Missing config.js. Add it to the repository root.';return;}
 const client=window.supabase.createClient(cfg.supabaseUrl,cfg.supabasePublishableKey);
 let mode='signin';
 const gate=document.getElementById('authGate'),wait=document.getElementById('workspaceWait'),form=document.getElementById('authForm'),msg=document.getElementById('authMsg'),submit=document.getElementById('authSubmit'),password=document.getElementById('authPassword');
 const say=t=>msg.textContent=t;
 function setMode(next){mode=next;document.getElementById('signInTab').classList.toggle('active',mode==='signin');document.getElementById('signUpTab').classList.toggle('active',mode==='signup');submit.textContent=mode==='signin'?'Sign in':'Create account';password.autocomplete=mode==='signin'?'current-password':'new-password';document.getElementById('forgotPassword').style.display=mode==='signin'?'block':'none';say('');}
 document.getElementById('signInTab').onclick=()=>setMode('signin');
 document.getElementById('signUpTab').onclick=()=>setMode('signup');
 function showAccount(user){gate.style.display='none';wait.style.display='flex';document.getElementById('signedInAs').textContent='Signed in as '+(user.email||'your account')+'.';}
 form.addEventListener('submit',async e=>{e.preventDefault();submit.disabled=true;say('Please wait…');try{const email=document.getElementById('authEmail').value.trim(),pass=password.value;let result;if(mode==='signup')result=await client.auth.signUp({email,password:pass,options:{emailRedirectTo:location.origin+location.pathname}});else result=await client.auth.signInWithPassword({email,password:pass});if(result.error)throw result.error;if(mode==='signup'&&!result.data.session){say('Account created! Check your email to confirm your address, then come back here to sign in.');}else if(result.data.user){showAccount(result.data.user);}}catch(err){say(err.message||'Something went wrong. Please try again.');}finally{submit.disabled=false;}});
 document.getElementById('forgotPassword').onclick=async()=>{const email=document.getElementById('authEmail').value.trim();if(!email){say('Enter your email address first.');return;}say('Sending password reset email…');const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});say(error?error.message:'If an account exists for that email, a reset link has been sent.');};
 document.getElementById('signOutBtn').onclick=async()=>{await client.auth.signOut();wait.style.display='none';gate.style.display='flex';say('Signed out.');};
 client.auth.getSession().then(({data,error})=>{if(error){say(error.message);return;}if(data.session)showAccount(data.session.user);});
 client.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'){wait.style.display='none';gate.style.display='flex';}else if(session&&event==='SIGNED_IN')showAccount(session.user);});
})();
