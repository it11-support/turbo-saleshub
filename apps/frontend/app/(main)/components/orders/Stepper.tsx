import { Steps } from 'primereact/steps'

type StepperProps = {
  activeStep: number
}

const Stepper = ({ activeStep }: StepperProps) => {
  return (
    <Steps
      model={[{ label: 'Pilih Pelanggan' }, { label: 'Pilih Produk' }]}
      activeIndex={activeStep}
      readOnly
    />
  )
}

export default Stepper
