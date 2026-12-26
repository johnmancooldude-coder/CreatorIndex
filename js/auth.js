(()=>{
 const client=window.ciSupabase;
 const gate=document.getElementById('authGate'),wait=document.getElementById('workspaceWait');
 const form=document.getElementById('authForm'),msg=document.getElementById('authMsg');
 const submit=document.getElementById('authSubmit'),password=document.getElementById('authPassword');
 const recovery=document.getElementById('passwordRecovery'),recoveryForm=document.getElementById('passwordRecoveryForm');
 const recoveryMsg=document.getElementById('recoveryMsg');
 if(!client){msg.textContent='Supabase client failed to initialize. Please refresh and try again.';return;}
 let mode='signin';
 const say=t=>msg.textContent=t;
 function showAccount(){gate.style.display='none';}
 function showRecovery(){document.getElementById('authCard').style.display='none';recovery.style.display='block';wait.style.display='none';gate.style.display='flex';}
 function hideRecovery(){recovery.style.display='none';document.getElementById('authCard').style.display='block';}
 function setMode(next){mode=next;document.getElementById('signInTab').classList.toggle('active',mode==='signin');document.getElementById('signUpTab').classList.toggle('active',mode==='signup');submit.textContent=mode==='signin'?'Sign in':'Create account';password.autocomplete=mode==='signin'?'current-password':'new-password';document.getElementById('forgotPassword').style.display=mode==='signin'?'block':'none';say('');}
 document.getElementById('signInTab').onclick=()=>setMode('signin');
 document.getElementById('signUpTab').onclick=()=>setMode('signup');
 form.addEventListener('submit',async e=>{e.preventDefault();submit.disabled=true;say('Please wait…');try{const email=document.getElementById('authEmail').value.trim(),pass=password.value;let result=mode==='signup'?await client.auth.signUp({email,password:pass,options:{emailRedirectTo:location.origin+location.pathname}}):await client.auth.signInWithPassword({email,password:pass});if(result.error)throw result.error;if(mode==='signup'&&!result.data.session)say('Account created! Check your email to confirm your address, then come back here to sign in.');else if(result.data.user)showAccount();}catch(err){say(err.message||'Something went wrong. Please try again.');}finally{submit.disabled=false;}});
 document.getElementById('forgotPassword').onclick=async()=>{const email=document.getElementById('authEmail').value.trim();if(!email){say('Enter your email address first.');return;}say('Sending password reset email…');const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});say(error?error.message:'If an account exists for that email, a reset link has been sent. Check your inbox and spam folder.');};
 recoveryForm.addEventListener('submit',async e=>{e.preventDefault();const next=document.getElementById('newPassword').value,confirm=document.getElementById('confirmNewPassword').value;recoveryMsg.textContent='';if(next.length<6){recoveryMsg.textContent='Use at least 6 characters.';return;}if(next!==confirm){recoveryMsg.textContent='Those passwords do not match.';return;}const btn=document.getElementById('saveNewPassword');btn.disabled=true;recoveryMsg.textContent='Updating password…';try{const {error}=await client.auth.updateUser({password:next});if(error)throw error;recoveryMsg.textContent='Password updated! You can now sign in with your new password.';recoveryForm.reset();await client.auth.signOut();hideRecovery();setMode('signin');say('Password updated. Sign in with your new password.');}catch(err){recoveryMsg.textContent=err.message||'Could not update password. Please request a new reset link.';}finally{btn.disabled=false;}});
 document.getElementById('backToSignIn').onclick=()=>{hideRecovery();setMode('signin');};
 document.getElementById('signOutBtn').onclick=async()=>{await client.auth.signOut();wait.style.display='none';gate.style.display='flex';say('Signed out.');};
 client.auth.getSession().then(({data,error})=>{if(error){say(error.message);return;}if(data.session&&!location.hash.includes('type=recovery'))showAccount();});
 client.auth.onAuthStateChange((event,session)=>{if(event==='PASSWORD_RECOVERY'){showRecovery();}else if(event==='SIGNED_OUT'){wait.style.display='none';gate.style.display='flex';}else if(session&&event==='SIGNED_IN'&&!location.hash.includes('type=recovery'))showAccount();});
 if(location.hash.includes('type=recovery'))showRecovery();
})();