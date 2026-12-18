import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PaymentQr } from './payment-qr';

describe('PaymentQr', () => {
  let component: PaymentQr;
  let fixture: ComponentFixture<PaymentQr>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PaymentQr],
    }).compileComponents();

    fixture = TestBed.createComponent(PaymentQr);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
