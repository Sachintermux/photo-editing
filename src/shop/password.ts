// Neither the password nor the file is kept in preferences.
export function password(message:string):Promise<string|null>{
  return new Promise(resolve=>{
    const dialog=document.createElement('dialog'), form=document.createElement('form')
    const label=document.createElement('label'), field=document.createElement('input')
    const cancel=document.createElement('button'), open=document.createElement('button')
    form.method='dialog'
    form.className='settings'
    label.textContent=message
    field.type='password'; field.autocomplete='off';field.autofocus=true
    cancel.type='button';cancel.textContent='Cancel';cancel.onclick=()=>dialog.close()
    open.type='submit';open.value='open';open.textContent='Open PDF';open.className='button primary'
    label.append(field);form.append(label,open,cancel);dialog.append(form)
    document.querySelector('.shop')!.append(dialog)
    dialog.onclose=()=>{resolve(dialog.returnValue==='open'?field.value:null);field.value='';dialog.remove()}
    dialog.showModal()
  })
}
